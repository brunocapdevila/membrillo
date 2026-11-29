/**
 * The commands of the app, to the views: a `milundo-commands` registry the
 * app makes (`createCommands`) and `CommandsProvider` hands down. The
 * workbench draws it and feeds it the keyboard; the model is the app's.
 */
import {
  type Command,
  type Commands,
  firstKeybinding,
  type Platform,
  typingKey,
} from "milundo-commands";
import { controlKey, createKeyOwnership, type KeyOwnership, takesText } from "./key-ownership.ts";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";

/** ⌘ on a Mac, Ctrl elsewhere: read once from the browser. */
export const detectPlatform = (): Platform =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "other";

/**
 * A key an app handles with its press and its release (a tap that plays, a hold that pans), which
 * a command, run on the press alone, cannot say. Routed by the same rule as the commands: never a
 * key what focus is on owns; Space on a control a click left focused is the claim's, not the
 * control's. Its release goes to it wherever focus went meanwhile.
 */
export interface KeyClaim {
  /** Whether it takes this press: the latest claim registered that does has it. */
  takes: (event: KeyboardEvent) => boolean;
  down: (event: KeyboardEvent) => void;
  up?: (event: KeyboardEvent) => void;
}

interface Provided {
  registry: Commands;
  report: (error: unknown) => void;
  subscribe: (listener: () => void) => () => void;
  /** The commands, a new array after each of the registry's notices (availability too). */
  commands: () => readonly Command[];
  /** Adds a key claim: its removal. */
  claim: (claim: KeyClaim) => () => void;
  /** The latest claim taking this press, if any. */
  claiming: (event: KeyboardEvent) => KeyClaim | undefined;
}

const Scope = createContext<Provided | null>(null);

function useProvided(): Provided {
  const provided = useContext(Scope);
  if (!provided) throw new Error("useCommandRegistry needs a <CommandsProvider> above it.");
  return provided;
}

export function useCommandRegistry(): Commands {
  return useProvided().registry;
}

/**
 * Claims a key while the component is mounted (`KeyClaim`): the latest `takes`, `down` and `up`
 * are asked, so inline functions do not claim again on each render. Without a `CommandsProvider`
 * (a page that is only a play), the claim listens on the window itself, after what focus is on,
 * by the same rule of who owns a key.
 */
export function useKeyClaim(claim: KeyClaim): void {
  const add = useContext(Scope)?.claim;
  const latest = useRef(claim);
  latest.current = claim;
  useEffect(() => {
    const own: KeyClaim = {
      takes: (event) => latest.current.takes(event),
      down: (event) => latest.current.down(event),
      up: (event) => latest.current.up?.(event),
    };
    if (add) return add(own);
    const ownership = createKeyOwnership();
    const following = ownership.attach(window);
    const pressed = new Set<string>();
    const down = (event: KeyboardEvent) => {
      if (event.defaultPrevented || ownership.owns(event) || !own.takes(event)) return;
      event.preventDefault();
      if (!event.repeat) pressed.add(event.code);
      own.down(event);
    };
    const up = (event: KeyboardEvent) => {
      if (!pressed.delete(event.code)) return;
      event.preventDefault();
      own.up?.(event);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up, true);
    return () => {
      following();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up, true);
    };
  }, [add]);
}

/**
 * Every registered command, kept current: a new array when one comes or
 * goes and when one becomes available or not, so a component memoized on it
 * (the React Compiler's) draws again.
 */
export function useCommands(): readonly Command[] {
  const { subscribe, commands } = useProvided();
  return useSyncExternalStore(subscribe, commands, commands);
}

/** One command by id, kept current: the one answering for it now. */
export function useCommandById(id: string): Command | undefined {
  const { registry, subscribe } = useProvided();
  const get = () => registry.get(id);
  return useSyncExternalStore(subscribe, get, get);
}

/**
 * Whether a command can run now, read as the component draws: `enabled`
 * may read app state the registry is not told of, so it is asked again on
 * every render, never memoized.
 */
export function useAvailable(id: string): boolean {
  const { registry, subscribe } = useProvided();
  const available = () => registry.isAvailable(id);
  return useSyncExternalStore(subscribe, available, available);
}

/** The ids of the commands that can run now, one per line: a value, so it compares equal while it holds. */
export function useAvailableIds(): string {
  const { registry, subscribe } = useProvided();
  const ids = () =>
    registry
      .list({ available: true })
      .map((command) => command.id)
      .join("\n");
  return useSyncExternalStore(subscribe, ids, ids);
}

/**
 * Registers commands for as long as the component is mounted, again when
 * the list changes. Each replaces a command of its id while it is here (the
 * one before answers again after); one whose keybinding or `when` does not
 * parse goes to the provider's `onError`, and the others are registered.
 */
export function useCommandList(commands: readonly Command[]) {
  const { registry, report } = useProvided();
  useEffect(() => {
    const removers = commands.flatMap((command) => {
      try {
        return [registry.register(command, { replace: true })];
      } catch (error) {
        report(error);
        return [];
      }
    });
    return () => removers.forEach((remove) => remove());
  }, [registry, report, commands]);
}

/** Registers one command for as long as the component is mounted, as `useCommandList` does. */
export function useCommand(command: Command) {
  useCommandList(useMemo(() => [command], [command]));
}

/**
 * Runs a command by id from a view. One not available by then does
 * nothing; a run that fails goes to `onError`.
 */
export function useRunCommand(): (id: string) => void {
  const { registry, report } = useProvided();
  return useCallback(
    (id) => {
      if (registry.isAvailable(id)) void registry.run(id).catch(report);
    },
    [registry, report],
  );
}

/** A keybinding as this platform writes it. */
export function useKeybindingLabel(binding: string | undefined) {
  const registry = useCommandRegistry();
  return binding && registry.label(binding);
}

/** A command's first keybinding, the one menus and the palette show, as this platform writes it. */
export const shortcutOf = (registry: Commands, command: Command) => {
  const binding = firstKeybinding(command.keybinding);
  return binding && registry.label(binding);
};

/** Whether a text field has it: an input that takes text, a text area, or anything editable. */
export const isTextField = takesText;

const chord = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey;

/**
 * Whether what focus is on keeps a key heard after it: a control key it owns (a slider's arrows, a
 * button walked onto), or a plain key in a select (its letters choose). Letters elsewhere stay the
 * app's as they were (a tool's key after a row clicked in a tree), and every chord runs commands.
 */
const keeps = (ownership: KeyOwnership, event: KeyboardEvent) =>
  !chord(event) &&
  !isTextField(document.activeElement) &&
  (controlKey(event) || document.activeElement instanceof HTMLSelectElement) &&
  ownership.owns(event);

/**
 * Provides the registry and feeds it the window's key presses, the event as
 * it is. The registry's `typing` context key follows focus in and out of
 * text fields, and is read again from the focused element before each
 * press (a focused field removed tells no one), so `press` leaves a field
 * the keys it owns. A command that fails, run from a menu, the palette or a
 * key, goes to `onError` (`console.error`); a registry made with its own
 * `onError` keeps its key presses' failures.
 *
 * Who has a control key (Space, Enter, the arrows, Home, End) is `ownership`'s to say
 * (`key-ownership.ts`, one of its own by default). Space and Enter on a control focus only landed
 * on are decided before the control hears them: a button, a select, a tab or a checkbox a click
 * left focused does not press again on Space, the app's binding runs, and its release is the
 * app's too; walked onto by the keyboard, the control keeps them. Every other key is heard as the
 * page hears it, after what focus is on (`keeps`), so a widget handling its own keys still does.
 */
export function CommandsProvider({
  registry,
  onError = console.error,
  ownership: given,
  children,
}: {
  registry: Commands;
  onError?: (error: unknown) => void;
  ownership?: KeyOwnership;
  children: ReactNode;
}) {
  // The latest `onError`, so an inline one does not register the views' commands again.
  const latestError = useRef(onError);
  latestError.current = onError;
  const report = useCallback((error: unknown) => latestError.current(error), []);
  const value = useMemo((): Provided => {
    // One subscription to the registry while anyone listens: a notice counts once, then fans out.
    const listeners = new Set<() => void>();
    let version = 0;
    let stop: (() => void) | undefined;
    let seen = { version: -1, from: registry.list(), commands: registry.list() };
    const subscribe = (listener: () => void) => {
      listeners.add(listener);
      stop ??= registry.subscribe(() => {
        version++;
        for (const each of listeners) each();
      });
      return () => {
        if (!listeners.delete(listener) || listeners.size > 0) return;
        stop?.();
        stop = undefined;
      };
    };
    const commands = () => {
      const from = registry.list();
      if (seen.version !== version || seen.from !== from)
        seen = { version, from, commands: [...from] };
      return seen.commands;
    };
    const claims: KeyClaim[] = [];
    const claim = (added: KeyClaim) => {
      claims.push(added);
      return () => void claims.splice(claims.indexOf(added), 1);
    };
    const claiming = (event: KeyboardEvent) => claims.findLast((each) => each.takes(event));
    return { registry, report, subscribe, commands, claim, claiming };
  }, [registry, report]);

  const ownership = useMemo(() => given ?? createKeyOwnership(), [given]);
  useEffect(() => (given ? undefined : ownership.attach(window)), [given, ownership]);

  useEffect(() => {
    const { context } = registry;
    const set = (target: EventTarget | null) => context.set(typingKey, isTextField(target));
    const focusIn = (event: FocusEvent) => set(event.target);
    const focusOut = (event: FocusEvent) => set(event.relatedTarget);
    /** Presses decided before what focus is on heard them: never pressed twice. */
    const early = new WeakSet<KeyboardEvent>();
    /** Keys whose press the app took early: their release is the app's too, not the control's. */
    const taken = new Set<string>();
    /** Keys a claim took, by code: their release goes to it, wherever focus went. */
    const held = new Map<string, KeyClaim>();
    /** A claim taking this press: it has it, and its release. */
    const claimed = (event: KeyboardEvent) => {
      const claim = value.claiming(event);
      if (!claim) return false;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) held.set(event.code, claim);
      claim.down(event);
      return true;
    };
    const press = (event: KeyboardEvent) => {
      const result = registry.press(event);
      if (result.kind === "none") return false;
      event.preventDefault();
      if (result.kind === "ran") result.done.catch(report);
      return true;
    };
    const decideEarly = (event: KeyboardEvent) => {
      // A key the app took, held: its repeats are the app's too, never the control's.
      if (event.repeat && taken.has(event.code)) {
        early.add(event);
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // A new press of a key: a release lost before it (the window left while it was held) is
      // forgotten, so this press's release reaches whoever has it.
      taken.delete(event.code);
      set(document.activeElement);
      if (!ownership.landedActivation(event)) return;
      early.add(event);
      if (claimed(event)) return;
      // Space is never a clicked control's, the app binding it or not (a menu's trigger opening
      // again under the hand that just closed it); Enter is the app's only where it binds it.
      if (!press(event) && event.key !== " ") return;
      // Not the control's: it never hears it, nor its release. Listeners on the window itself (an
      // app's own router) still do.
      event.preventDefault();
      event.stopPropagation();
      taken.add(event.code);
    };
    const releaseEarly = (event: KeyboardEvent) => {
      const claim = held.get(event.code);
      if (claim) {
        held.delete(event.code);
        event.preventDefault();
        event.stopPropagation();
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
    const onKey = (event: KeyboardEvent) => {
      if (early.has(event)) return;
      set(document.activeElement);
      if (keeps(ownership, event)) return;
      // A claim, where what focus is on neither took the key nor owns it.
      if (!event.defaultPrevented && !ownership.owns(event) && claimed(event)) return;
      press(event);
    };
    set(document.activeElement);
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", focusOut);
    window.addEventListener("keydown", decideEarly, true);
    window.addEventListener("keyup", releaseEarly, true);
    window.addEventListener("blur", lost);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", focusOut);
      window.removeEventListener("keydown", decideEarly, true);
      window.removeEventListener("keyup", releaseEarly, true);
      window.removeEventListener("blur", lost);
      window.removeEventListener("keydown", onKey);
      context.set(typingKey, false);
    };
  }, [registry, report, ownership, value]);
  return <Scope.Provider value={value}>{children}</Scope.Provider>;
}
