/**
 * `Dock` and `Dock.Panel`: a dock whose panels are declared where their state is, as the
 * inspector's nodes are. Each `Dock.Panel` registers with the nearest `Dock`, wherever it sits
 * below it (a provider, a fragment, a condition), and draws its children itself, in its panel's
 * own element: they keep the state and context of where they are written. JSX says which panels
 * there are, the layout says where.
 */
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type Layout, panelsInSight, panelsOf, removePanel } from "./dock.ts";
import {
  createOwns,
  ElementPlace,
  PanelInside,
  type PanelOwns,
  type WhenHidden,
} from "./dock-panels.tsx";
import { DockFrame, type DockViewProps, type PanelSpec } from "./dock-view.tsx";
import type { PanelError } from "./panel-boundary.tsx";
import { createStore, useStore } from "./store.ts";

export type DockProps = Omit<DockViewProps, "panels"> & {
  /** Anything with `Dock.Panel`s somewhere inside. Nothing else in it shows. */
  children?: ReactNode;
};

export interface DockPanelProps {
  /** Unique in its dock: what the layout names. */
  id: string;
  title: string;
  /** Its mark in a sidebar's rail. Made once, outside the component: a new element each render draws the dock again. */
  icon?: ReactNode;
  /** Whether it can be closed; true by default. */
  closable?: boolean;
  /** Its own buttons (a "?"), in its group's header while it is the active tab. */
  actions?: ReactNode;
  /** What becomes of it out of sight: `keep` (the default) or `pause`. */
  whenHidden?: WhenHidden;
  children?: ReactNode;
}

type Declared = Pick<DockPanelProps, "id" | "title" | "icon" | "closable"> & { actions: boolean };

const same = (a: PanelSpec, b: Declared) =>
  a.title === b.title &&
  a.icon === b.icon &&
  a.closable === b.closable &&
  !!a.actions === b.actions;

/** Where a panel's actions show. Its element is asked for as it is drawn: one closed has let go of its own. */
const ActionsPlace = ({ panel, owns }: { panel: string; owns: PanelOwns }) => (
  <ElementPlace element={owns.ownOf(panel).actions} elements={owns.elements} />
);

/** The panels declared now, by id: a new object only once what the dock draws of one is other. */
function createRegistry(owns: PanelOwns) {
  const specs = createStore<Readonly<Record<string, PanelSpec>>>({});
  const owners = new Map<string, object>();
  const refused = new WeakSet<object>();
  return {
    specs,
    owns,
    /** Whether `owner` is the one that declared this panel. */
    has: (owner: object, id: string) => owners.get(id) === owner,
    /** A panel mounted, or drawn again with other props. */
    declare(owner: object, panel: Declared) {
      const { id, title, icon, closable, actions } = panel;
      const other = owners.get(id);
      if (other && other !== owner) {
        if (!refused.has(owner)) console.error(`Two panels of one Dock have the id "${id}"`);
        refused.add(owner);
        return;
      }
      owners.set(id, owner);
      const before = specs.get()[id];
      if (before && same(before, panel)) return;
      const spec: PanelSpec = {
        title,
        icon,
        ...(closable !== undefined && { closable }),
        // Drawn by the panel, as its content is: the dock holds only their place.
        actions: actions && <ActionsPlace panel={id} owns={owns} />,
        render: () => null,
      };
      specs.set({ ...specs.get(), [id]: spec });
    },
    withdraw(owner: object, id: string) {
      if (owners.get(id) !== owner) return;
      owners.delete(id);
      const { [id]: _, ...rest } = specs.get();
      specs.set(rest);
    },
  };
}

interface Scope {
  registry: ReturnType<typeof createRegistry>;
  /** The panels the dock holds, and those of them in sight. */
  held: ReadonlySet<string>;
  inSight: ReadonlySet<string>;
  onError: PanelError;
}

const DockScope = createContext<Scope | null>(null);

/** The same set while it holds the same panels: a split resized draws no panel's declaration again. */
function usePanelSet(panels: readonly string[]): ReadonlySet<string> {
  const key = JSON.stringify(panels);
  return useMemo(() => new Set(JSON.parse(key) as string[]), [key]);
}

/** The declarations, told what the dock holds of them. */
function Declarations({
  layout,
  registry,
  onError,
  children,
}: {
  layout: Layout;
  registry: Scope["registry"];
  onError: PanelError;
  children: ReactNode;
}) {
  const held = usePanelSet(panelsOf(layout));
  const inSight = usePanelSet(panelsInSight(layout));
  const { keepOnly } = registry.owns;
  useEffect(() => keepOnly([...held]), [held, keepOnly]);
  const scope = useMemo(
    () => ({ registry, held, inSight, onError }),
    [registry, held, inSight, onError],
  );
  return (
    <DockScope.Provider value={scope}>
      {/* The panels draw in elements of their own: what else is written here takes no room. */}
      <div style={{ display: "none" }}>{children}</div>
    </DockScope.Provider>
  );
}

/** `layout` without the panels not declared now, the same object when all are. */
const declaredIn = (layout: Layout, specs: Readonly<Record<string, PanelSpec>>) =>
  panelsOf(layout)
    .filter((id) => !specs[id])
    .reduce(removePanel, layout);

/**
 * The dock (`DockView`) with its panels declared inside it. A panel the layout holds and nothing
 * declares is not drawn, and leaves the layout with its next change; one declared that the layout
 * does not hold is closed (`addPanel` opens it).
 */
export function Dock({ children, layout, ...props }: DockProps) {
  const [registry] = useState(() => createRegistry(createOwns()));
  const specs = useStore(registry.specs);
  const shown = useMemo(() => declaredIn(layout, specs), [layout, specs]);
  return (
    <DockFrame
      {...props}
      layout={shown}
      panels={specs}
      owns={registry.owns}
      contents={(onError) => (
        <Declarations layout={shown} registry={registry} onError={onError}>
          {children}
        </Declarations>
      )}
    />
  );
}

/** A panel of the nearest `Dock`, drawn while its layout holds it. Draws nothing outside one. */
function Panel({ id, title, icon, closable, actions, whenHidden, children }: DockPanelProps) {
  const scope = useContext(DockScope);
  const registry = scope?.registry;
  const [owner] = useState(() => ({}));
  const acts = !!actions;
  useLayoutEffect(
    () => registry?.declare(owner, { id, title, icon, closable, actions: acts }),
    [registry, owner, id, title, icon, closable, acts],
  );
  useLayoutEffect(() => () => registry?.withdraw(owner, id), [registry, owner, id]);
  if (!scope || !scope.held.has(id) || !scope.registry.has(owner, id)) return null;
  const own = scope.registry.owns.ownOf(id);
  return (
    <>
      <PanelInside
        id={id}
        title={title}
        own={own}
        shown={scope.inSight.has(id)}
        whenHidden={whenHidden}
        onError={scope.onError}
      >
        {children}
      </PanelInside>
      {own.actions && createPortal(actions, own.actions)}
    </>
  );
}

Dock.Panel = Panel;
