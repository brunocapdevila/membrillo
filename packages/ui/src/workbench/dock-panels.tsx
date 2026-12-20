/**
 * What a dock draws of a panel, in the panel's own element, whichever way it was declared: a
 * `PanelSpec` (`DockView`) or a `Dock.Panel`.
 */
import {
  Activity,
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { createDockHeaderChannel, DockHeaderScope } from "./dock-header.tsx";
import { PanelBoundary, type PanelError } from "./panel-boundary.tsx";
import { createPanelElements, panelElement, type PanelElements } from "./panel-elements.ts";

/**
 * What becomes of a panel out of sight (behind another tab, folded, behind a maximised group).
 * `keep` (the default): it goes on as it was, and may rest by itself (`usePanelShown`). `pause`:
 * its state, its elements and its scrolling stay, its effects stop, and start again once it is
 * shown (React's `Activity`): for one whose effects only follow something, never one whose
 * effects make what it must keep.
 */
export type WhenHidden = "keep" | "pause";

const ShownScope = createContext(true);

/**
 * Whether the dock panel this is drawn in is in sight: its tab is the active one, its group is
 * not folded, collapsed away or behind a maximised one, and the same holds of the panel its dock
 * is nested in. True outside a dock.
 */
export const usePanelShown = (): boolean => useContext(ShownScope);

/** A panel's element, its actions' and its composed header's. */
export interface PanelOwn {
  element: HTMLElement | undefined;
  actions: HTMLElement | undefined;
  header: ReturnType<typeof createDockHeaderChannel>;
}

/** What a dock keeps of each of its panels. */
export interface PanelOwns {
  /** The panels' own elements, moved to the groups that show them. */
  elements: PanelElements;
  /** What is a panel's own, the same wherever it is shown, until it is closed. */
  ownOf: (panel: string) => PanelOwn;
  /** Lets go of what was the own of panels the layout no longer holds. */
  keepOnly: (panels: readonly string[]) => void;
}

export function createOwns(): PanelOwns {
  const elements = createPanelElements();
  const owns = new Map<string, PanelOwn>();
  return {
    elements,
    ownOf(panel) {
      let own = owns.get(panel);
      if (!own) {
        own = {
          element: panelElement(),
          actions: panelElement(),
          header: createDockHeaderChannel(panelElement()),
        };
        owns.set(panel, own);
      }
      return own;
    },
    keepOnly(panels) {
      for (const [panel, { element, actions, header }] of owns) {
        if (panels.includes(panel)) continue;
        owns.delete(panel);
        for (const gone of [element, actions, header.state.get().host])
          if (gone) elements.forget(gone);
      }
    },
  };
}

/** Where an element of a panel's shows: it is put here, and taken to its next place when this goes. */
export function ElementPlace({
  element,
  elements,
  scrolls = false,
}: {
  element: HTMLElement | undefined;
  elements: PanelElements;
  /** Whether what this is in scrolls it: where it had got to goes with the element. */
  scrolls?: boolean;
}) {
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const at = place.current;
    if (element && at) return elements.show(element, at, scrolls ? at.parentElement : undefined);
  }, [element, elements, scrolls]);
  return <div ref={place} style={{ display: "contents" }} />;
}

/** A panel's content, drawn in its own element: stopping alone if it throws, told whether it is in sight. */
export function PanelInside({
  id,
  title,
  own,
  shown,
  whenHidden = "keep",
  onError,
  children,
}: {
  id: string;
  title: string;
  own: PanelOwn;
  /** Whether its dock shows it. */
  shown: boolean;
  whenHidden?: WhenHidden | undefined;
  onError: PanelError;
  children?: ReactNode;
}) {
  // A panel of a dock nested in a panel out of sight is out of sight too.
  const inSight = usePanelShown() && shown;
  if (!own.element) return null;
  return createPortal(
    <ShownScope.Provider value={inSight}>
      <DockHeaderScope.Provider value={own.header}>
        <Activity mode={inSight || whenHidden === "keep" ? "visible" : "hidden"}>
          <PanelBoundary panel={id} title={title} onError={onError}>
            {children}
          </PanelBoundary>
        </Activity>
      </DockHeaderScope.Provider>
    </ShownScope.Provider>,
    own.element,
  );
}
