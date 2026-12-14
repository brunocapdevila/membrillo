/**
 * Toggles set by dragging over them, as Photoshop's layers' eyes: the one
 * pressed flips, and sets what every one the drag passes over becomes (all
 * shown, or all hidden; all locked, or all free), the rows between two the
 * pointer was over included, so a quick drag misses none. Headless: a list
 * tells it the toggles the pointer is over (`eyeDragging` follows the
 * pointer on a page, by an attribute naming each toggle's row). Used by the
 * motas editor's systems' eyes and Genome Studio's Scene panel (eye and
 * padlock).
 */

export interface EyeDrag {
  /** The pointer is over the eye of `id`: it, and the eyes between it and the last, take the drag's state. */
  over(id: string): void;
}

/**
 * Starts a drag on the eye of `first`: it flips, and the drag shows or
 * hides as it now does. `order` is the rows' ids as they are listed; `shown` says whether one is drawn; `set` draws or hides one.
 */
export function startEyeDrag(
  first: string,
  order: readonly string[],
  shown: (id: string) => boolean,
  set: (id: string, show: boolean) => void,
): EyeDrag {
  const show = !shown(first);
  set(first, show);
  let last = order.indexOf(first);
  return {
    over(id) {
      const at = order.indexOf(id);
      if (at < 0 || at === last) return;
      const step = last < 0 ? 0 : Math.sign(at - last);
      for (let row = last < 0 ? at : last + step; ; row += step) {
        const passed = order[row]!;
        if (shown(passed) !== show) set(passed, show);
        if (row === at) break;
      }
      last = at;
    },
  };
}

/** The attribute naming the row an eye belongs to: `data-eye="<id>"`; another column, another attribute. */
export const eyeAttribute = "data-eye";

/**
 * Whether a pointer going down on an eye starts a drag: a mouse's or a
 * pen's main button. A touch is left to the press, which a scroll cancels;
 * a screen reader's press comes as a pointer of no size (as React Aria
 * reads it: VoiceOver's 0 × 0, TalkBack's 1 × 1 with no pressure), left to
 * the press too, or the eye would flip twice.
 */
export function startsEyeDrag(
  event: Pick<PointerEvent, "button" | "pointerType" | "width" | "height" | "pressure" | "detail">,
): boolean {
  if (event.button !== 0) return false;
  if (event.pointerType !== "mouse" && event.pointerType !== "pen") return false;
  const noSize = event.width === 0 && event.height === 0;
  const talkBack =
    event.width === 1 && event.height === 1 && event.pressure === 0 && event.detail === 0;
  return !noSize && !talkBack;
}

/**
 * Follows the pointer on `page` until it is let go (or found moving with
 * no button held: a release the page never heard, taken by a context menu
 * or another window), telling `drag` the toggle under it (by `attribute`,
 * `data-eye` unless told), whichever element holds the pointer's capture.
 * While it lasts no native drag starts (a row the toggle is in may be
 * draggable: the sweep is the press's, not the row's).
 */
export function eyeDragging(page: Document, drag: EyeDrag, attribute = eyeAttribute): void {
  const move = (event: PointerEvent) => {
    if (event.buttons === 0) {
      end();
      return;
    }
    const eye = page
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest(`[${attribute}]`)
      ?.getAttribute(attribute);
    if (eye) drag.over(eye);
  };
  const noDrag = (event: Event) => event.preventDefault();
  const end = () => {
    page.removeEventListener("pointermove", move);
    page.removeEventListener("pointerup", end);
    page.removeEventListener("pointercancel", end);
    page.removeEventListener("dragstart", noDrag, true);
  };
  page.addEventListener("dragstart", noDrag, true);
  page.addEventListener("pointermove", move);
  page.addEventListener("pointerup", end);
  page.addEventListener("pointercancel", end);
}
