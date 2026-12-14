/**
 * The commands of the app, to the views: a registry the app makes (milundo's `createCommands`, or any of
 * the shape in `commands.ts`) and `CommandsProvider` hands down. The workbench draws it and feeds it the
 * keyboard; the model is the app's.
 */
import {
  type Command,
  type CommandRegistry as Commands,
  firstKeybinding,
  type Platform,
  typingKey,
} from "./commands.ts";
import { takesText } from "./key-ownership.ts";
import { createKeyRouter, type KeyClaim, type KeyRouter } from "./key-router.ts";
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

interface Provided {
  registry: Commands;
  report: (error: unknown) => void;
  subscribe: (listener: () => void) => () => void;
  /** The commands, a new array after each of the registry's notices (availability too). */
  commands: () => readonly Command[];
  /** The page's key router: claims are made on it. */
  keys: KeyRouter;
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
 * Claims a key while the component is mounted (`KeyClaim`, on the page's key router): the latest
 * `takes`, `down` and `up` are asked, so inline functions do not claim again on each render.
 * Without a `CommandsProvider` (a page that is only a play), a router of its own routes it, by the
 * same rule.
 */
export function useKeyClaim(claim: KeyClaim): void {
  const keys = useContext(Scope)?.keys;
  const latest = useRef(claim);
  latest.current = claim;
  useEffect(() => {
    const own: KeyClaim = {
      takes: (event) => latest.current.takes(event),
      down: (event) => latest.current.down(event),
      up: (event) => latest.current.up?.(event),
      get rank() {
        return latest.current.rank;
      },
    };
    if (keys) return keys.claim(own);
    const alone = createKeyRouter();
    const detach = alone.attach(window);
    const remove = alone.claim(own);
    return () => {
      remove();
      detach();
    };
  }, [keys]);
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

/**
 * Provides the registry and feeds it the window's key presses, the event as
 * it is. The registry's `typing` context key follows focus in and out of
 * text fields, and is read again from the focused element before each
 * press (a focused field removed tells no one), so `press` leaves a field
 * the keys it owns. A command that fails, run from a menu, the palette or a
 * key, goes to `onError` (`console.error`); a registry made with its own
 * `onError` keeps its key presses' failures.
 *
 * The keys reach the commands through the page's key router (`key-router.ts`): `keys`, one an
 * app made and attached before (melidrome's world), or one of the provider's own, attached to the
 * window while it is mounted. The router asks what focus is on first (a field, a control the
 * keyboard walked onto, a list), then the app's claims, then these commands; Space on a control
 * a click left focused never presses it again.
 */
export function CommandsProvider({
  registry,
  onError = console.error,
  keys: given,
  children,
}: {
  registry: Commands;
  onError?: (error: unknown) => void;
  keys?: KeyRouter;
  children: ReactNode;
}) {
  // The latest `onError`, so an inline one does not register the views' commands again.
  const latestError = useRef(onError);
  latestError.current = onError;
  const report = useCallback((error: unknown) => latestError.current(error), []);
  const keys = useMemo(() => given ?? createKeyRouter(), [given]);
  useEffect(() => (given ? undefined : keys.attach(window)), [given, keys]);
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
    return { registry, report, subscribe, commands, keys };
  }, [registry, report, keys]);

  useEffect(() => {
    const { context } = registry;
    const set = (target: EventTarget | null) => context.set(typingKey, isTextField(target));
    const focusIn = (event: FocusEvent) => set(event.target);
    const focusOut = (event: FocusEvent) => set(event.relatedTarget);
    set(document.activeElement);
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", focusOut);
    const handing = keys.commands((event) => {
      set(document.activeElement);
      const result = registry.press(event);
      if (result.kind === "none") return false;
      event.preventDefault();
      if (result.kind === "ran") result.done.catch(report);
      return result.kind === "pending" ? "pending" : true;
    });
    return () => {
      handing();
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", focusOut);
      context.set(typingKey, false);
    };
  }, [registry, report, keys]);
  return <Scope.Provider value={value}>{children}</Scope.Provider>;
}
