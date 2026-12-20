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
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { groupsOf, type Layout, panelsOf, removePanel } from "./dock.ts";
import { panelsInSight } from "./dock-rooms.ts";
import {
  createOwns,
  ElementPlace,
  PanelInside,
  type PanelOwn,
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

type Declared = Pick<DockPanelProps, "id" | "title" | "icon" | "closable" | "whenHidden"> & {
  actions: boolean;
};

const same = (a: PanelSpec, b: Declared) =>
  a.title === b.title &&
  a.icon === b.icon &&
  a.closable === b.closable &&
  a.whenHidden === b.whenHidden &&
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
  /** Those React has hidden: each keeps its panel until one in sight declares it. */
  const hidden = new WeakSet<object>();
  /** Drops the panels let go of that no other has taken over since. */
  const sweep = () => {
    const now = Object.entries(specs.get());
    const left = now.filter(([id]) => owners.has(id));
    if (left.length < now.length) specs.set(Object.fromEntries(left));
  };
  return {
    specs,
    owns,
    /** A panel mounted, or drawn again with other props. Whether the id is its own. */
    declare(owner: object, panel: Declared): boolean {
      const { id, title, icon, closable, actions, whenHidden } = panel;
      hidden.delete(owner);
      const other = owners.get(id);
      if (other && other !== owner && !hidden.has(other)) {
        if (!refused.has(owner)) console.error(`Two panels of one Dock have the id "${id}"`);
        refused.add(owner);
        return false;
      }
      owners.set(id, owner);
      const before = specs.get()[id];
      if (before && same(before, panel)) return true;
      const spec: PanelSpec = {
        title,
        icon,
        ...(closable !== undefined && { closable }),
        ...(whenHidden && { whenHidden }),
        // Drawn by the panel, as its content is: the dock holds only their place.
        actions: actions && <ActionsPlace panel={id} owns={owns} />,
        render: () => null,
      };
      specs.set({ ...specs.get(), [id]: spec });
      return true;
    },
    /** A panel hidden with the tree it is in, until it declares itself again; unmounted, it is let go of besides. */
    hide(owner: object) {
      hidden.add(owner);
      sweep();
    },
    /** A panel unmounted, or under another id now: swept at the latest once React is done. */
    release(owner: object, id: string) {
      if (owners.get(id) !== owner) return;
      owners.delete(id);
      queueMicrotask(sweep);
    },
  };
}

interface Scope {
  registry: ReturnType<typeof createRegistry>;
  /** What is the own of each panel the dock holds: another once one was closed and opened again. */
  held: ReadonlyMap<string, PanelOwn>;
  /** Those whose tab is their group's active one, and those in sight. */
  active: ReadonlySet<string>;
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
  const panels = usePanelSet(panelsOf(layout));
  const active = usePanelSet(groupsOf(layout).map((group) => group.active));
  const inSight = usePanelSet(panelsInSight(layout));
  const { keepOnly, ownOf } = registry.owns;
  useEffect(() => keepOnly([...panels]), [panels, keepOnly]);
  const held = useMemo(() => new Map([...panels].map((id) => [id, ownOf(id)])), [panels, ownOf]);
  const scope = useMemo(
    () => ({ registry, held, active, inSight, onError }),
    [registry, held, active, inSight, onError],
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

const keepInert = (element: HTMLElement, inert: boolean) => {
  element.inert = inert;
};

/** A panel of the nearest `Dock`, drawn while its layout holds it. Draws nothing outside one. */
function Panel({ id, title, icon, closable, actions, whenHidden, children }: DockPanelProps) {
  const scope = useContext(DockScope);
  const registry = scope?.registry;
  const [owner] = useState(() => ({}));
  const acts = !!actions;
  /** The id it has declared as its own. */
  const [mine, setMine] = useState<string>();
  // React takes layout effects back each time it hides a tree (`Activity`, a `Suspense` that waits), and
  // an insertion effect only as it unmounts one: hidden, a panel is still declared.
  useInsertionEffect(() => () => registry?.release(owner, id), [registry, owner, id]);
  useLayoutEffect(() => {
    const panel = { id, title, icon, closable, actions: acts, whenHidden };
    setMine(registry?.declare(owner, panel) ? id : undefined);
  }, [registry, owner, id, title, icon, closable, acts, whenHidden]);
  // After the insertion effect of the same unmount: its tab goes with it, in one drawing.
  useLayoutEffect(() => () => registry?.hide(owner), [registry, owner, id]);
  const own = scope?.held.get(id);
  // Kept beside another tab, as its content is, where the keyboard would reach them unseen.
  const beside = !!scope?.active.has(id);
  useLayoutEffect(() => own?.actions && keepInert(own.actions, !beside), [own, beside]);
  if (!scope || !own || mine !== id) return null;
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
