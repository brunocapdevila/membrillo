/**
 * Permanent elements for a dock's panels: React draws a panel into an element of its own (a
 * portal), and the dock only moves that element to where the panel is shown. To React the panel
 * never moves, so a tab dragged to another group, or floated in a window, keeps its state, its
 * canvas and its scrolling.
 */

/** Whether the browser moves an element as it is: its scrolling, its focus, a frame's page kept. */
const movesWhole = typeof Element !== "undefined" && "moveBefore" in Element.prototype;

type Moving = HTMLElement & { moveBefore(node: Node, child: Node | null): void };

interface Kept {
  scrolled: { element: Element; top: number; left: number }[];
  focused: HTMLElement | undefined;
}

/** What a browser without `moveBefore` forgets of an element it moves. */
function keptOf(element: HTMLElement): Kept {
  const { activeElement } = element.ownerDocument;
  return {
    scrolled: [element, ...element.querySelectorAll("*")]
      .filter((inner) => inner.scrollTop !== 0 || inner.scrollLeft !== 0)
      .map((inner) => ({ element: inner, top: inner.scrollTop, left: inner.scrollLeft })),
    focused:
      activeElement instanceof HTMLElement && element.contains(activeElement)
        ? activeElement
        : undefined,
  };
}

function giveBack({ scrolled, focused }: Kept) {
  for (const { element, top, left } of scrolled) {
    element.scrollTop = top;
    element.scrollLeft = left;
  }
  focused?.focus({ preventScroll: true });
}

/** A dock's panel elements, and where each waits between two places. */
export function createPanelElements() {
  const elements = new Map<string, HTMLElement>();
  const kept = new WeakMap<HTMLElement, Kept>();
  // Between two places for one commit, never painted there; with a size, and neither hidden nor
  // inert: an element moved where it has no box forgets its scrolling, one it cannot focus its focus.
  let parking: HTMLElement | undefined;

  const move = (element: HTMLElement, to: HTMLElement) => {
    if (movesWhole && element.isConnected && to.isConnected) {
      // Laid out where it is first: moved twice before that, Chromium (153) forgets its scrolling.
      void element.offsetWidth;
      (to as Moving).moveBefore(element, null);
    } else to.append(element);
  };

  return {
    /** The element of this id, made the first time with `className`; none without a page (a server's render). */
    elementOf(this: void, id: string, className?: string): HTMLElement | undefined {
      if (typeof document === "undefined") return undefined;
      let element = elements.get(id);
      if (!element) {
        element = document.createElement("div");
        if (className) element.className = className;
        elements.set(id, element);
      }
      return element;
    },
    /** Shows an element in `place`; what this returns takes it out, to its next place. */
    show(this: void, element: HTMLElement, place: HTMLElement) {
      move(element, place);
      const before = kept.get(element);
      if (before) giveBack(before);
      kept.delete(element);
      return () => {
        // Another place took it meanwhile, or the dock is gone.
        if (element.parentNode !== place || !parking?.isConnected) return;
        if (!movesWhole) kept.set(element, keptOf(element));
        move(element, parking);
      };
    },
    /** The dock's root, which holds the parking. */
    attach(this: void, root: HTMLElement | null) {
      if (!root) return;
      parking ??= root.ownerDocument.createElement("div");
      parking.dataset.dockParking = "";
      parking.ariaHidden = "true";
      parking.style.cssText =
        "position:absolute;inset:0;overflow:hidden;opacity:0;pointer-events:none;z-index:-1";
      root.append(parking);
    },
  };
}

export type PanelElements = ReturnType<typeof createPanelElements>;
