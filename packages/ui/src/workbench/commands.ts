/**
 * The command registry the workbench draws, as the workbench needs it: what its menu bar, command palette
 * and keyboard read and call. The app owns the model and makes the registry (milundo's `createCommands`
 * makes one of this shape); the workbench depends on the shape alone, so any registry with it works.
 */

/** Which modifier is the main one: ⌘ on a Mac, Ctrl elsewhere. */
export type Platform = "mac" | "other";

export interface Command<C = unknown> {
  /** Unique in a registry: "file.save", "sketch.flip". */
  id: string;
  title: string;
  /** Groups commands in menus and the palette, such as "File" or "View". */
  category?: string;
  description?: string;
  /** Keys that run it: "Mod+S", a chord "Mod+K Mod+S"; several in an array, the first one shown. */
  keybinding?: string | readonly string[];
  /** When it is available, over the registry's context keys. */
  when?: string;
  /** A last check with the host's context, after `when`. */
  enabled?(context: C): boolean;
  run(context: C): void | Promise<void>;
  /** Shows what it would do while the palette rests on it; returns what takes that back. */
  preview?(context: C): (() => void) | void;
}

/** A key press as the registry reads it: a `KeyboardEvent` is one, or a press handed from a frame. */
export interface KeyInput {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  repeat?: boolean;
  defaultPrevented?: boolean;
}

/** What a key press did: ran a command, started (or continued) a chord, or nothing. */
export type KeyResult =
  | { kind: "ran"; done: Promise<void> }
  | { kind: "pending" }
  | { kind: "none" };

export interface CommandRegistry<C = unknown> {
  readonly platform: Platform;
  /** The facts `when` clauses read; the workbench sets `typing` (`typingKey`) as focus moves. */
  readonly context: { set(key: string, value: unknown): void };
  /** Adds a command; the returned function removes it. */
  register(command: Command<C>, options?: { replace?: boolean }): () => void;
  get(id: string): Command<C> | undefined;
  /** In registration order; without a filter, the same array until the registry changes. */
  list(filter?: { available?: boolean }): readonly Command<C>[];
  isAvailable(id: string): boolean;
  run(id: string): Promise<void>;
  preview(id: string): (() => void) | undefined;
  /** Feeds a key press: runs the command it completes, if any. */
  press(input: KeyInput): KeyResult;
  /** A keybinding as people read it: "⌘S" on a Mac, "Ctrl+S" elsewhere. */
  label(keybinding: string): string;
  /** Told when commands come or go, or one becomes available or not. */
  subscribe(listener: () => void): () => void;
}

/** The context key the workbench sets while focus is in a text field, so typing never runs a command. */
export const typingKey = "typing";

/** The first keybinding of one or several: the one menus and the palette show. */
export const firstKeybinding = (
  keybinding: string | readonly string[] | undefined,
): string | undefined => (typeof keybinding === "string" ? keybinding : keybinding?.[0]);
