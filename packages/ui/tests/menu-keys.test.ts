import { describe, expect, it } from "vite-plus/test";
import { keysOf } from "../src/actions/menu-keys.ts";

describe("a menu shortcut's keys", () => {
  it("gives each modifier glyph and the key a cell of its own", () => {
    expect(keysOf("⌘S")).toEqual(["⌘", "S"]);
    expect(keysOf("⇧⌘E")).toEqual(["⇧", "⌘", "E"]);
    expect(keysOf("⌘,")).toEqual(["⌘", ","]);
  });

  it("keeps a named key whole", () => {
    expect(keysOf("⌘F1")).toEqual(["⌘", "F1"]);
    expect(keysOf("F2")).toEqual(["F2"]);
  });

  it("keeps a shortcut spelled with plus signs in one cell, and a lone plus a key", () => {
    expect(keysOf("Ctrl+Shift+E")).toEqual(["Ctrl+Shift+E"]);
    expect(keysOf("⌘+")).toEqual(["⌘", "+"]);
    expect(keysOf("+")).toEqual(["+"]);
  });
});
