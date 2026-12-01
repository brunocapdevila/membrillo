/**
 * The keys of a page, routed in one place by one written order: what focus is on first, by key
 * ownership's rule (`key-ownership.ts`); then the app's claims (a key handled with its press and
 * its release: a note held, a tap that plays, a hold that pans), by rank; then the app's commands
 * (the commands provider hands them over). A page has one router: the commands provider makes its
 * own, or uses the one an app made before it (melidrome's world, for its computer keys and
 * transport), and `useKeyClaim` claims on it.
 *
 * - Space and Enter on a control focus only landed on (a click, a popup closing after one) are
 *   decided before the control hears them: a claim's, else a command's; Space is never the
 *   control's then, Enter is where nothing of the app's takes it.
 * - A claim takes its key before what focus is on hears it, wherever focus does not own it.
 * - Every other key reaches the commands as the page hears it, after what focus is on: a key it
 *   owns or already handled is left to it, so a widget handling its own keys still does.
 * - A key a claim or the app took has its repeats and its release taken too, wherever focus went
 *   meanwhile; the window losing focus lets every such key go.
 */
import {
  controlKey,
  letter,
  rows,
  createKeyOwnership,
  type KeyOwnership,
  type KeyOwnershipOptions,
  takesText,
} from "./key-ownership.ts";

/**
 * A key an app handles with its press and its release, which a command, run on the press alone,
 * cannot say. Never a key what focus is on owns; Space on a control a click left focused is the
 * claim's, not the control's. Its release goes to it wherever focus went meanwhile.
 */
export interface KeyClaim {
  /** Whether it takes this press: of the claims that do, the lowest rank, then the latest, has it. */
  takes: (event: KeyboardEvent) => boolean;
  down: (event: KeyboardEvent) => void;
  up?: (event: KeyboardEvent) => void;
  /** Its place before others (0 by default): melidrome's computer keys before its transport. */
  rank?: number;
}

export interface KeyRouter {
  /** Who owns a key, by what focus is on and how it came there. */
  readonly ownership: KeyOwnership;
  /** Adds a claim: its removal. */
  claim(claim: KeyClaim): () => void;
  /**
   * Who runs the app's commands on a press (the commands provider): whether it took the press (a
   * command ran), or `"pending"` when a chord waits for its next stroke, which then goes to the
   * commands whatever focus is on. Its removal.
   */
  commands(press: (event: KeyboardEvent) => boolean | "pending"): () => void;
  /** Routes `target`'s keys (the window), and follows how focus comes there: its removal. */
  attach(target: EventTarget): () => void;
}

const chord = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey;

/**
 * Whether what focus is on keeps a key heard after it: a control key it owns (a slider's arrows, a
 * button walked onto), a plain key in a select (its letters choose), or a letter in a tree walked
 * onto (its type-to-find, even where no row matches). Letters elsewhere stay the app's (a tool's
 * key after a row clicked in a tree), and every chord runs commands.
 */
const keeps = (ownership: KeyOwnership, event: KeyboardEvent) => {
  const focused = document.activeElement;
  const walkedRow = letter(event) && focused?.closest(rows) != null && !ownership.landedKey(event);
  return (
    !chord(event) &&
    !takesText(focused) &&
    (controlKey(event) || focused instanceof HTMLSelectElement || walkedRow) &&
    ownership.owns(event)
  );
};

/** A modifier alone (⌘, Shift…): a chord still waits through it. */
const isModifier = (event: KeyboardEvent) =>
  event.key === "Meta" || event.key === "Control" || event.key === "Alt" || event.key === "Shift";

export function createKeyRouter(options: KeyOwnershipOptions = {}): KeyRouter {
  const ownership = createKeyOwnership(options);
  const claims: KeyClaim[] = [];
  let runCommands: ((event: KeyboardEvent) => boolean | "pending") | undefined;
  /** A chord waits for its next stroke: that stroke is the commands', not what focus is on. */
  let chording = false;
  /** Keys a claim took, by code: their release goes to it. */
  const held = new Map<string, KeyClaim>();
  /** Keys the app took from a control early: their repeats and release are the app's too. */
  const taken = new Set<string>();
  /** Presses decided before what focus is on heard them: never decided twice. */
  const early = new WeakSet<KeyboardEvent>();

  const claiming = (event: KeyboardEvent) => {
    let best: KeyClaim | undefined;
    for (const each of claims)
      if (each.takes(event) && (!best || (each.rank ?? 0) <= (best.rank ?? 0))) best = each;
    return best;
  };
  /** A claim taking this press has it, and its release; nothing after the router hears it. */
  const claimed = (event: KeyboardEvent) => {
    const claim = claiming(event);
    if (!claim) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) held.set(event.code, claim);
    claim.down(event);
    return true;
  };
  const commanded = (event: KeyboardEvent) => {
    const took = runCommands?.(event) ?? false;
    chording = took === "pending";
    return took !== false;
  };

  const decideEarly = (event: KeyboardEvent) => {
    // A key the app took, held: its repeats are the app's too, never the control's.
    if (event.repeat && taken.has(event.code)) {
      early.add(event);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    // A new press: a release lost before it (the window left while it was held) is forgotten.
    taken.delete(event.code);
    // A chord's next stroke is the commands', before what focus is on (a tree's type-to-find).
    if (chording && !isModifier(event)) {
      early.add(event);
      if (!commanded(event)) return;
      event.preventDefault();
      event.stopPropagation();
      taken.add(event.code);
      return;
    }
    // A claim takes its key before what focus is on hears it, wherever focus does not own it (a
    // note played with a select clicked does not make it choose by the letter).
    if (!ownership.owns(event) && claimed(event)) {
      early.add(event);
      return;
    }
    if (!ownership.landedKey(event)) return;
    early.add(event);
    // Space is never a clicked control's, the app binding it or not (a menu's trigger opening
    // again under the hand that just closed it); Enter, or a letter on a clicked row, is the app's
    // only where it binds it.
    if (!commanded(event) && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    taken.add(event.code);
  };
  const heard = (event: KeyboardEvent) => {
    if (early.has(event) || (!chording && keeps(ownership, event))) return;
    commanded(event);
  };
  const released = (event: KeyboardEvent) => {
    const claim = held.get(event.code);
    if (claim) {
      held.delete(event.code);
      event.preventDefault();
      event.stopImmediatePropagation();
      claim.up?.(event);
      return;
    }
    if (!taken.delete(event.code)) return;
    event.preventDefault();
    event.stopPropagation();
  };
  // The window losing focus lets every taken key go: their releases never come.
  const lost = () => {
    taken.clear();
    for (const [code, claim] of held) {
      held.delete(code);
      claim.up?.(new KeyboardEvent("keyup", { code }));
    }
  };

  return {
    ownership,
    claim(added) {
      claims.push(added);
      return () => {
        const at = claims.indexOf(added);
        if (at < 0) return;
        claims.splice(at, 1);
        for (const [code, owner] of held) if (owner === added) held.delete(code);
      };
    },
    commands(press) {
      runCommands = press;
      return () => {
        if (runCommands === press) runCommands = undefined;
      };
    },
    attach(target) {
      const following = ownership.attach(target);
      const down = (event: Event) => decideEarly(event as KeyboardEvent);
      const after = (event: Event) => heard(event as KeyboardEvent);
      const up = (event: Event) => released(event as KeyboardEvent);
      target.addEventListener("keydown", down, true);
      target.addEventListener("keyup", up, true);
      target.addEventListener("keydown", after);
      target.addEventListener("blur", lost);
      return () => {
        following();
        target.removeEventListener("keydown", down, true);
        target.removeEventListener("keyup", up, true);
        target.removeEventListener("keydown", after);
        target.removeEventListener("blur", lost);
      };
    },
  };
}
