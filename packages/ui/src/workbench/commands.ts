/**
 * Commands and their keybindings: one registry the menu bar, the command
 * palette and the keyboard all read. Pure: no DOM, the caller feeds key strokes.
 */

export interface Command {
  id: string;
  title: string;
  /** A line on what it does, under its title in menus and the palette. */
  description?: string;
  /** Groups commands in the palette, such as "File" or "View". */
  category?: string;
  /** Keys that run it: "Mod+S", "Shift+Alt+F", a chord "Mod+K Mod+S", or "F1". */
  keybinding?: string;
  run: () => void;
  /** Whether it can run now; disabled in menus and skipped by keys when false. */
  enabled?: () => boolean;
}

export type Platform = "mac" | "other";

/** One key press: the key and the modifiers held. */
export interface Stroke {
  key: string;
  mod: boolean;
  shift: boolean;
  alt: boolean;
}

/** What a keyboard event carries, as far as keybindings care. */
export interface KeyInput {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

const normaliseKey = (key: string) => (key.length === 1 ? key.toUpperCase() : key);

/** "Mod+Shift+P" to strokes; a space separates the strokes of a chord. */
export function parseKeybinding(binding: string): Stroke[] {
  return binding
    .trim()
    .split(/\s+/)
    .map((stroke) => {
      const parts = stroke.split("+");
      const key = parts.pop()!;
      const has = (name: string) => parts.some((part) => part.toLowerCase() === name);
      return { key: normaliseKey(key), mod: has("mod"), shift: has("shift"), alt: has("alt") };
    });
}

/** The stroke a key event makes: Mod is ⌘ on a Mac and Ctrl elsewhere. */
export function strokeOf(event: KeyInput, platform: Platform): Stroke {
  return {
    key: normaliseKey(event.key),
    mod: platform === "mac" ? event.metaKey : event.ctrlKey,
    shift: event.shiftKey,
    alt: event.altKey,
  };
}

const sameStroke = (a: Stroke, b: Stroke) =>
  a.key === b.key && a.mod === b.mod && a.shift === b.shift && a.alt === b.alt;

const macSymbols = { mod: "⌘", shift: "⇧", alt: "⌥" };

/** A keybinding as people read it: "⇧⌘P" on a Mac, "Ctrl+Shift+P" elsewhere. */
export function formatKeybinding(binding: string, platform: Platform): string {
  return parseKeybinding(binding)
    .map((stroke) => {
      if (platform === "mac")
        return `${stroke.alt ? macSymbols.alt : ""}${stroke.shift ? macSymbols.shift : ""}${
          stroke.mod ? macSymbols.mod : ""
        }${stroke.key}`;
      return [stroke.mod && "Ctrl", stroke.alt && "Alt", stroke.shift && "Shift", stroke.key]
        .filter(Boolean)
        .join("+");
    })
    .join(" ");
}

/** What a key stroke did: ran a command, started (or continued) a chord, or nothing. */
export type KeyResult = { kind: "ran"; command: Command } | { kind: "pending" } | { kind: "none" };

export interface CommandRegistry {
  /** Adds a command; the returned function removes it again. */
  register: (command: Command) => () => void;
  get: (id: string) => Command | undefined;
  list: () => Command[];
  /** Runs a command by id if it is enabled; whether it ran. */
  run: (id: string) => boolean;
  /** Feeds a key stroke: runs the command it completes, if any. */
  press: (event: KeyInput) => KeyResult;
  /** Calls `listener` whenever commands are added or removed. */
  subscribe: (listener: () => void) => () => void;
  readonly platform: Platform;
}

const isEnabled = (command: Command) => command.enabled?.() ?? true;

export function createCommandRegistry(platform: Platform): CommandRegistry {
  const commands = new Map<string, Command>();
  const listeners = new Set<() => void>();
  let snapshot: Command[] = [];
  let pending: Stroke[] = [];
  const changed = () => {
    snapshot = [...commands.values()];
    for (const listener of listeners) listener();
  };

  return {
    platform,
    register(command) {
      commands.set(command.id, command);
      changed();
      return () => {
        if (commands.get(command.id) === command) {
          commands.delete(command.id);
          changed();
        }
      };
    },
    get: (id) => commands.get(id),
    list: () => snapshot,
    run(id) {
      const command = commands.get(id);
      if (!command || !isEnabled(command)) return false;
      command.run();
      return true;
    },
    press(event) {
      const strokes = [...pending, strokeOf(event, platform)];
      let prefix = false;
      for (const command of commands.values()) {
        if (!command.keybinding || !isEnabled(command)) continue;
        const binding = parseKeybinding(command.keybinding);
        if (!strokes.every((stroke, i) => binding[i] && sameStroke(stroke, binding[i]))) continue;
        if (binding.length === strokes.length) {
          pending = [];
          command.run();
          return { kind: "ran", command };
        }
        prefix = true;
      }
      pending = prefix ? strokes : [];
      return prefix ? { kind: "pending" } : { kind: "none" };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
