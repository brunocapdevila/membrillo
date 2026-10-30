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

/** Whether a text field has it: an input that takes text, a text area, or anything editable. */
export const isTextField = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && !notText.has(target.type)));

/**
 * A plain key (no Mod, Ctrl or Alt) in a focused select: its letters and
 * arrows choose. Every chord still runs commands there, ⌘Z and ⌘C too: a
 * select has no undo or clipboard of its own.
 */
const selectKeeps = (event: KeyboardEvent) =>
  document.activeElement instanceof HTMLSelectElement &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.altKey;

/**
 * Provides the registry and feeds it the window's key presses, the event as
 * it is. The registry's `typing` context key follows focus in and out of
 * text fields, and is read again from the focused element before each
 * press (a focused field removed tells no one), so `press` leaves a field
 * the keys it owns. A command that fails, run from a menu, the palette or a
 * key, goes to `onError` (`console.error`); a registry made with its own
 * `onError` keeps its key presses' failures.
 */
export function CommandsProvider({
  registry,
  onError = console.error,
  children,
}: {
  registry: Commands;
  onError?: (error: unknown) => void;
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
    return { registry, report, subscribe, commands };
  }, [registry, report]);

  useEffect(() => {
    const { context } = registry;
    const set = (target: EventTarget | null) => context.set(typingKey, isTextField(target));
    const focusIn = (event: FocusEvent) => set(event.target);
    const focusOut = (event: FocusEvent) => set(event.relatedTarget);
    const onKey = (event: KeyboardEvent) => {
      set(document.activeElement);
      if (selectKeeps(event)) return;
      const result = registry.press(event);
      if (result.kind === "none") return;
      event.preventDefault();
      if (result.kind === "ran") result.done.catch(report);
    };
    set(document.activeElement);
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", focusOut);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", focusOut);
      window.removeEventListener("keydown", onKey);
      context.set(typingKey, false);
    };
  }, [registry, report]);
  return <Scope.Provider value={value}>{children}</Scope.Provider>;
}
