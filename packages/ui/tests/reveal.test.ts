import { describe, expect, it } from "vite-plus/test";
import { revealBy, type Box } from "../src/navigation/reveal.ts";

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const list = box(100, 1700, 300, 30);

describe("revealing an item in its scroller", () => {
  it("leaves a scroller alone when the item shows whole, wherever the scroller is on the page", () => {
    expect(revealBy(list, box(120, 1700, 60, 30))).toEqual({ x: 0, y: 0 });
  });

  it("scrolls the least way to an item past either end", () => {
    expect(revealBy(list, box(380, 1700, 60, 30))).toEqual({ x: 40, y: 0 });
    expect(revealBy(list, box(70, 1700, 60, 30))).toEqual({ x: -30, y: 0 });
    expect(revealBy(box(0, 0, 100, 100), box(0, 150, 100, 20))).toEqual({ x: 0, y: 70 });
  });

  it("shows an item's start when it is larger than the scroller", () => {
    expect(revealBy(list, box(350, 1700, 400, 30))).toEqual({ x: 250, y: 0 });
  });
});
