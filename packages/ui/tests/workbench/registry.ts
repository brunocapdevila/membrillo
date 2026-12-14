/**
 * A command registry for the workbench's tests: the shape `CommandRegistry` asks for, and no more. An app
 * brings its own registry (any of that shape); this one is a stand-in so the tests exercise the workbench's
 * provider, palette and key routing, not a commands library. Keybindings are strokes of `Mod`, `Shift` and
 * `Alt` with a key ("Mod+S", "Space", a chord "Mod+K B"); a stroke with no `Mod` is the field's while the
 * `typing` key is set; `when` is not read.
 */
import type {
  Command,
  CommandRegistry,
  KeyInput,
  KeyResult,
  Platform,
} from "../../src/workbench/commands.ts";

interface Stroke {
  key: string;
  mod: boolean;
  shift: boolean;
  alt: boolean;
}

export class KeybindingError extends Error {
  override name = "KeybindingError";
}

const modifierKeys = new Set(["Meta", "Control", "Shift", "Alt"]);
const keyName = (key: string) => (key === " " ? "space" : key.toLowerCase());

const parseStroke = (text: string): Stroke => {
  const parts = text.split("+");
  const key = parts.pop();
  if (!key) throw new KeybindingError(`No key in "${text}"`);
  const stroke = { key: keyName(key), mod: false, shift: false, alt: false };
  for (const part of parts) {
    if (part === "Mod") stroke.mod = true;
    else if (part === "Shift") stroke.shift = true;
    else if (part === "Alt") stroke.alt = true;
    else throw new KeybindingError(`Unknown modifier "${part}" in "${text}"`);
  }
  return stroke;
};

const bindingsOf = (command: Command): Stroke[][] => {
  const all =
    typeof command.keybinding === "string" ? [command.keybinding] : (command.keybinding ?? []);
  return all.map((binding) => binding.split(" ").map(parseStroke));
};

const same = (a: Stroke, b: Stroke) =>
  a.key === b.key && a.mod === b.mod && a.shift === b.shift && a.alt === b.alt;

interface Entry {
  command: Command;
  bindings: Stroke[][];
  below?: Entry;
}

export function createRegistry({ platform }: { platform: Platform }) {
  const entries = new Map<string, Entry>();
  const listeners = new Set<() => void>();
  const facts = new Map<string, unknown>();
  let listed: readonly Command[] | undefined;
  let pending: Stroke[] = [];
  const changed = () => {
    listed = undefined;
    for (const listener of listeners) listener();
  };
  const available = (entry: Entry | undefined): entry is Entry =>
    entry !== undefined && (entry.command.enabled?.(undefined) ?? true);
  const settle = (command: Command) => {
    try {
      return Promise.resolve(command.run(undefined));
    } catch (error) {
      return Promise.reject(error);
    }
  };

  const registry = {
    platform,
    context: {
      get: (key: string) => facts.get(key),
      set(key: string, value: unknown) {
        if (facts.get(key) === value) return;
        facts.set(key, value);
        changed();
      },
    },
    register(command: Command, options?: { replace?: boolean }) {
      const below = entries.get(command.id);
      if (below && !options?.replace)
        throw new Error(`A command "${command.id}" is already registered`);
      const entry: Entry = { command, bindings: bindingsOf(command), below };
      entries.set(command.id, entry);
      changed();
      let removed = false;
      return () => {
        if (removed) return;
        removed = true;
        const top = entries.get(command.id);
        if (top === entry) {
          if (entry.below) entries.set(command.id, entry.below);
          else entries.delete(command.id);
        } else {
          // Replaced since: taken out of the chain below the one answering now.
          let above = top;
          while (above && above.below !== entry) above = above.below;
          if (!above) return;
          above.below = entry.below;
        }
        changed();
      };
    },
    get: (id: string) => entries.get(id)?.command,
    list(filter?: { available?: boolean }) {
      listed ??= [...entries.values()].map((entry) => entry.command);
      if (filter?.available === undefined) return listed;
      return listed.filter((command) => available(entries.get(command.id)) === filter.available);
    },
    isAvailable: (id: string) => available(entries.get(id)),
    run(id: string) {
      const entry = entries.get(id);
      if (!available(entry))
        return Promise.reject(new Error(`The command "${id}" is not available now`));
      return settle(entry.command);
    },
    preview(id: string) {
      const entry = entries.get(id);
      return available(entry) ? (entry.command.preview?.(undefined) ?? undefined) : undefined;
    },
    press(input: KeyInput): KeyResult {
      if (input.repeat || input.defaultPrevented || modifierKeys.has(input.key))
        return { kind: "none" };
      const stroke: Stroke = {
        key: keyName(input.key),
        mod: platform === "mac" ? input.metaKey : input.ctrlKey,
        shift: input.shiftKey,
        alt: input.altKey,
      };
      if (!pending.length && !stroke.mod && facts.get("typing") === true) return { kind: "none" };
      const strokes = [...pending, stroke];
      let waits = false;
      for (const entry of entries.values()) {
        if (!available(entry)) continue;
        for (const binding of entry.bindings) {
          if (!strokes.every((each, i) => binding[i] !== undefined && same(binding[i], each)))
            continue;
          if (binding.length > strokes.length) {
            waits = true;
            continue;
          }
          pending = [];
          const { command } = entry;
          const done = settle(command).catch((cause: unknown) => {
            throw new Error(`The command "${command.id}" failed`, { cause });
          });
          return { kind: "ran", done };
        }
      }
      pending = waits ? strokes : [];
      return waits ? { kind: "pending" } : { kind: "none" };
    },
    label: (binding: string) =>
      binding
        .split(" ")
        .map((text) => {
          const stroke = parseStroke(text);
          const key = stroke.key.length === 1 ? stroke.key.toUpperCase() : text.split("+").pop()!;
          return platform === "mac"
            ? `${stroke.alt ? "⌥" : ""}${stroke.shift ? "⇧" : ""}${stroke.mod ? "⌘" : ""}${key}`
            : [stroke.mod && "Ctrl", stroke.alt && "Alt", stroke.shift && "Shift", key]
                .filter(Boolean)
                .join("+");
        })
        .join(" "),
    subscribe(listener: () => void) {
      const entry = () => listener();
      listeners.add(entry);
      return () => {
        listeners.delete(entry);
      };
    },
  };
  // The shape the workbench reads, checked: what it asks of an app's registry.
  const shaped: CommandRegistry = registry;
  return Object.assign(shaped, { context: registry.context });
}

export type TestRegistry = ReturnType<typeof createRegistry>;
