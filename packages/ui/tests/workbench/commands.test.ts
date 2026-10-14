import { describe, expect, it, vi } from "vite-plus/test";
import {
  createCommandRegistry,
  formatKeybinding,
  parseKeybinding,
  strokeOf,
  type KeyInput,
} from "../src/commands.ts";

const key = (k: string, mods: Partial<KeyInput> = {}): KeyInput => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
});

describe("keybindings", () => {
  it("parse modifiers, keys and chords", () => {
    expect(parseKeybinding("Mod+Shift+p")).toEqual([
      { key: "P", mod: true, shift: true, alt: false },
    ]);
    expect(parseKeybinding("Mod+K  Mod+S")).toHaveLength(2);
    expect(parseKeybinding("F1")).toEqual([{ key: "F1", mod: false, shift: false, alt: false }]);
  });

  it("read Mod as ⌘ on a Mac and Ctrl elsewhere", () => {
    expect(strokeOf(key("s", { metaKey: true }), "mac").mod).toBe(true);
    expect(strokeOf(key("s", { metaKey: true }), "other").mod).toBe(false);
    expect(strokeOf(key("s", { ctrlKey: true }), "other").mod).toBe(true);
  });

  it("format for each platform", () => {
    expect(formatKeybinding("Mod+Shift+P", "mac")).toBe("⇧⌘P");
    expect(formatKeybinding("Alt+F", "mac")).toBe("⌥F");
    expect(formatKeybinding("Mod+Shift+P", "other")).toBe("Ctrl+Shift+P");
    expect(formatKeybinding("Mod+K Mod+S", "other")).toBe("Ctrl+K Ctrl+S");
    expect(formatKeybinding("Alt+F", "other")).toBe("Alt+F");
  });
});

describe("a command registry", () => {
  it("runs commands by id, unless disabled or unknown", () => {
    const registry = createCommandRegistry("mac");
    const run = vi.fn();
    let enabled = false;
    registry.register({ id: "save", title: "Save", run, enabled: () => enabled });
    expect(registry.run("save")).toBe(false);
    enabled = true;
    expect(registry.run("save")).toBe(true);
    expect(registry.run("nothing")).toBe(false);
    expect(run).toHaveBeenCalledOnce();
  });

  it("runs the command a key stroke completes", () => {
    const registry = createCommandRegistry("mac");
    const run = vi.fn();
    registry.register({ id: "save", title: "Save", keybinding: "Mod+S", run });
    registry.register({ id: "quiet", title: "No keys", run: vi.fn() });
    expect(registry.press(key("s", { metaKey: true }))).toMatchObject({ kind: "ran" });
    expect(registry.press(key("s"))).toEqual({ kind: "none" });
    expect(run).toHaveBeenCalledOnce();
  });

  it("waits for the rest of a chord, and drops it on a wrong key", () => {
    const registry = createCommandRegistry("other");
    const run = vi.fn();
    registry.register({ id: "saveAll", title: "Save all", keybinding: "Mod+K Mod+S", run });
    expect(registry.press(key("k", { ctrlKey: true }))).toEqual({ kind: "pending" });
    expect(registry.press(key("s", { ctrlKey: true }))).toMatchObject({ kind: "ran" });
    expect(registry.press(key("k", { ctrlKey: true }))).toEqual({ kind: "pending" });
    expect(registry.press(key("x"))).toEqual({ kind: "none" });
    expect(registry.press(key("s", { ctrlKey: true }))).toEqual({ kind: "none" });
    expect(run).toHaveBeenCalledOnce();
  });

  it("skips disabled commands for keys", () => {
    const registry = createCommandRegistry("mac");
    registry.register({
      id: "a",
      title: "A",
      keybinding: "F2",
      run: vi.fn(),
      enabled: () => false,
    });
    expect(registry.press(key("F2"))).toEqual({ kind: "none" });
  });

  it("lists, finds and removes commands, telling subscribers", () => {
    const registry = createCommandRegistry("mac");
    const listener = vi.fn();
    const stop = registry.subscribe(listener);
    const command = { id: "a", title: "A", run: vi.fn() };
    const remove = registry.register(command);
    expect(registry.get("a")).toBe(command);
    expect(registry.list()).toEqual([command]);
    // A replaced command is not removed by its old handle.
    const replacement = { ...command, title: "A2" };
    registry.register(replacement);
    remove();
    expect(registry.get("a")).toBe(replacement);
    const removeReplacement = registry.register(replacement);
    removeReplacement();
    expect(registry.get("a")).toBeUndefined();
    stop();
    registry.register({ id: "b", title: "B", run: vi.fn() });
    expect(listener).toHaveBeenCalledTimes(4);
    expect(registry.platform).toBe("mac");
  });
});
