/**
 * Who has a key: what focus is on, or the app (its shortcuts, its transport). One written order,
 * not each listener guessing from where focus is, and never where focus goes: a dialog still
 * gives focus back to its trigger, a select to itself.
 *
 * 1. **What keys are typed into, or a surface open over the page** (a text field, a dialog, a
 *    menu, a listbox): theirs, all of them.
 * 2. **A list a letter finds in** (a tree, a grid, a select): its letters and moving keys however
 *    focus came; Space and Enter once the keyboard walked onto it. One exception: a letter the app
 *    binds to a command, on a row only clicked, is the app's (a tool's key after an entity picked
 *    in a scene's tree runs the tool, not the tree's type-to-find); a claim of every letter (a
 *    computer keyboard's notes) still leaves the tree its letters.
 * 3. **A control with a value or a place** (a slider, a spin button, a tab list): its moving keys
 *    (the arrows, Home, End) however focus came.
 * 4. **Any control**: its activation keys (Space, Enter) and moving keys once the keyboard walked
 *    onto it (Tab, an arrow). A control a click or a closing popup left focused has none: a click
 *    is not the keyboard moving to it, so Space after a click is the app's (play), not the
 *    clicked button's, select's, tab's or checkbox's.
 *
 * Everything else is the app's. Taken from melidrome's keyboard router (#788), where it was
 * proven, and made the workbench's for every app: the commands provider asks it before running
 * a key, and melidrome's router before its claims.
 */

/** Surfaces open over the page: every key theirs. */
const surfaces =
  "[role=dialog], [role=alertdialog], [role=menu], [role=listbox], [data-holds-space]";
/** Lists a letter finds an item in: their letters and moving keys however focus came. */
const lists = "[role=tree], [role=treegrid], [role=grid], select";
/** The lists of rows (not a select): a letter the app binds is its own after a row is clicked. */
export const rows = "[role=tree], [role=treegrid], [role=grid]";
/** Controls Space or Enter presses, toggles or opens: theirs once the keyboard walked onto them. */
const pressed =
  "button, a[href], input:not([type=range]), select, [role=button], [role=checkbox], [role=switch], [role=radio], [role=tab], [role=combobox], [aria-haspopup]";
/**
 * The keys that activate a control, by what they are (`key`, as commands match them): Space and
 * Enter, the numpad's Enter too.
 */
const activating = (event: KeyboardEvent) => event.key === " " || event.key === "Enter";
/**
 * The keys that move within a control: a value's least, a list's first, a step. By `key`, so the
 * numpad's arrows with NumLock off are arrows too.
 */
const moving = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);
/** Controls with a value or a place the moving keys move, however focus came. */
const ranged =
  "input, select, [role=slider], [role=spinbutton], [role=combobox], [role=tablist], [role=radiogroup]";
/**
 * A key a focused control takes for itself, on its own element, before the page hears it (React
 * Aria's buttons stop Space there): whoever decides who has it must do so before the control.
 */
export const controlKey = (event: KeyboardEvent): boolean =>
  plain(event) && (activating(event) || moving.has(event.key));

const plain = (event: KeyboardEvent) => !event.metaKey && !event.ctrlKey && !event.altKey;
/** A character a list's type-to-find takes (a letter, a digit): one printed character, not Space. */
export const letter = (event: KeyboardEvent) => event.key.length === 1 && event.key !== " ";

/** The keys that walk focus: the focus they bring is the keyboard's. */
const walks = new Set(["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

const notText = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/** What keys are typed into: an input that takes text, a text area, anything editable. */
export const takesText = (node: EventTarget | null): boolean =>
  node instanceof HTMLElement &&
  (node.isContentEditable ||
    node instanceof HTMLTextAreaElement ||
    (node instanceof HTMLInputElement && !notText.has(node.type)));

/**
 * On a control focus landed on without the keyboard walking there (a click, a popup closing): the
 * browser would draw the keyboard's ring on it at the next key (Chromium does after any click),
 * as if it had been walked onto, while its keys are the app's. membrillo's base styles hide it.
 */
export const landedFocus = "data-landed-focus";

export interface KeyOwnershipOptions {
  /**
   * Whether focus on this element names the editor in front, so its keys are the app's (a
   * document's tab, in an editor of documents). None by default.
   */
  inFront?: (focused: Element) => boolean;
}

export interface KeyOwnership {
  /** Whether what focus is on has this key: then nothing of the app's acts on it. */
  owns(event: KeyboardEvent): boolean;
  /**
   * Whether this is Space or Enter on a control focus only landed on (a button, a select, a tab,
   * a checkbox, a list's row, clicked or given focus back by a popup after a click), or a letter
   * on a tree's or a grid's row so landed on: not the control's, though it would take it on its
   * own element first (a tree's type-to-find stops the letter there). A claim never takes such a
   * letter (the row owns it); only a command does. Space is never the control's then,
   * whether or not the app binds it; Enter and a letter are the app's only where it binds them (a
   * row clicked, then Enter, still opens it; a letter no command has still finds a row). Only
   * these are decided before the control hears them; a widget the rule does not know (a
   * viewport, a splitter) always hears its keys.
   */
  landedKey(event: KeyboardEvent): boolean;
  /** Follows how focus comes in `target` (the window): walked by the keyboard or landed. Its removal. */
  attach(target: EventTarget): () => void;
}

export function createKeyOwnership({ inFront }: KeyOwnershipOptions = {}): KeyOwnership {
  /**
   * The element the keyboard walked focus onto (Tab, an arrow). Focus given back to a control by a
   * popup closing is not walking, however the popup was used: chosen from with Enter, its trigger
   * leaves Space to the app again (melidrome's transport plays), and Enter opens it again.
   */
  let walked: Element | null = null;
  let walking = false;
  /** Whether the pointer, not the keyboard, was used last: only then is a control marked landed. */
  let pointerLast = false;
  /** The element walked onto when the window lost focus: focus coming back to it is still walked. */
  let leftWith: Element | null = null;
  const owns = (event: KeyboardEvent) => {
    const at = event.target instanceof Node ? event.target.ownerDocument : globalThis.document;
    const focused = at?.activeElement ?? null;
    if (event.isComposing || takesText(event.target) || takesText(focused)) return true;
    if (!focused || focused.closest(surfaces)) return !!focused;
    if (inFront?.(focused)) return false;
    const walkedHere = focused === walked;
    if (focused.closest(lists)) return !activating(event) || walkedHere;
    if (moving.has(event.key) && focused.closest(ranged)) return true;
    return (
      walkedHere &&
      focused.closest(pressed) !== null &&
      (activating(event) || moving.has(event.key))
    );
  };
  return {
    owns,
    landedKey(event) {
      if (!plain(event)) return false;
      const focused = (event.target as Node | null)?.ownerDocument?.activeElement ?? null;
      if (!focused) return false;
      if (activating(event))
        return !owns(event) && focused.closest(`${pressed}, ${lists}`) !== null;
      // A row's letter, where the keyboard did not walk to it: a tree's or a grid's, never a
      // select's (its letters choose), never in a surface over the page.
      return (
        letter(event) &&
        focused !== walked &&
        focused.closest(rows) !== null &&
        !focused.closest(surfaces) &&
        !takesText(focused)
      );
    },
    attach(target) {
      const key = (event: Event) => {
        const press = event as KeyboardEvent;
        walking = walks.has(press.key) && !press.metaKey && !press.ctrlKey && !press.altKey;
        pointerLast = false;
      };
      const pointer = () => {
        walking = false;
        walked = null;
        leftWith = null;
        pointerLast = true;
      };
      const focus = (event: Event) => {
        const element = event.target;
        // The window coming back (⌘-Tab away and back) gives focus back to where it was: walked
        // there before, still walked.
        const back = element instanceof Element && element === leftWith;
        leftWith = null;
        // A key moving focus within the list of rows it walked onto (type-to-find, Home, End, a
        // page): still the keyboard's, so the list keeps its letters.
        const list = walked?.closest(rows);
        const within =
          !pointerLast && !!list && element instanceof Element && list.contains(element);
        walked = (walking || back || within) && element instanceof Element ? element : null;
        if (!(element instanceof Element)) return;
        // Walked onto: a mark left from before (no focus-out comes from a control disabled or
        // hidden while focused) goes. The mark (no keyboard ring) is for a control the pointer put
        // focus on: given back by a popup used from the keyboard, the ring stays, so a keyboard
        // user always sees where focus is, though Space there is the app's.
        if (walked || !pointerLast) element.removeAttribute(landedFocus);
        else if (element.matches(pressed) && !takesText(element))
          element.setAttribute(landedFocus, "");
      };
      const away = (event: Event) => {
        if (event.target === target) leftWith = walked;
      };
      const unfocus = (event: Event) => {
        if (event.target instanceof Element) event.target.removeAttribute(landedFocus);
      };
      target.addEventListener("keydown", key, true);
      target.addEventListener("pointerdown", pointer, true);
      target.addEventListener("focusin", focus, true);
      target.addEventListener("focusout", unfocus, true);
      target.addEventListener("blur", away);
      return () => {
        target.removeEventListener("blur", away);
        target.removeEventListener("keydown", key, true);
        target.removeEventListener("pointerdown", pointer, true);
        target.removeEventListener("focusin", focus, true);
        target.removeEventListener("focusout", unfocus, true);
      };
    },
  };
}
