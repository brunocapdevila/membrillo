import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { formatKeybinding, type Command, type CommandRegistry, type Platform } from "./commands.ts";

/** ⌘ on a Mac, Ctrl elsewhere: read once from the browser. */
export const detectPlatform = (): Platform =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "other";

const Commands = createContext<CommandRegistry | null>(null);

export function useCommandRegistry(): CommandRegistry {
  const registry = useContext(Commands);
  if (!registry) throw new Error("useCommandRegistry needs a <CommandsProvider> above it.");
  return registry;
}

/** Every registered command, kept current. */
export function useCommands(): Command[] {
  const registry = useCommandRegistry();
  return useSyncExternalStore(registry.subscribe, registry.list, registry.list);
}

/** Registers a command for as long as the component is mounted. */
export function useCommand(command: Command) {
  const registry = useCommandRegistry();
  useEffect(() => registry.register(command), [registry, command]);
}

/** A keybinding as this platform writes it. */
export function useKeybindingLabel(binding: string | undefined) {
  const registry = useCommandRegistry();
  return binding && formatKeybinding(binding, registry.platform);
}

const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * Provides the registry and listens for its keybindings on the window. While
 * typing in a field, only bindings with a modifier or a function key apply.
 * The focused element counts as well as the event's target: react-aria's
 * Autocomplete (the command palette) re-sends the keys typed in its field
 * from its list.
 */
export function CommandsProvider({
  registry,
  children,
}: {
  registry: CommandRegistry;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      const plain = !event.metaKey && !event.ctrlKey && !event.altKey && !/^F\d+$/.test(event.key);
      if (plain && (editable(event.target) || editable(document.activeElement))) return;
      if (registry.press(event).kind !== "none") event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [registry]);
  return <Commands.Provider value={registry}>{children}</Commands.Provider>;
}
