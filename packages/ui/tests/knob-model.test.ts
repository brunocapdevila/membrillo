import { describe, expect, it } from "vite-plus/test";
import {
  angleOf,
  arc,
  dragged,
  fraction,
  keyed,
  pixelsForRange,
  pointAt,
  snap,
  sweep,
} from "../src/inputs/knob-model.ts";

const unit = { min: 0, max: 1, step: 0.1 };
const free = { min: -1, max: 1, step: 0 };

describe("a knob's maths", () => {
  it("snaps to its step from its min, within its range, without float noise", () => {
    expect(snap(0.34, unit)).toBe(0.3);
    expect(snap(0.25 + 1e-9, unit)).toBe(0.3);
    expect(snap(2, unit)).toBe(1);
    expect(snap(-3, unit)).toBe(0);
    expect(snap(0.123, free)).toBe(0.123);
    expect(snap(7, { min: 5, max: 20, step: 5 })).toBe(5);
  });

  it("places a value along its arc, from bottom left round to bottom right", () => {
    expect(fraction(0.5, unit)).toBe(0.5);
    expect(fraction(9, unit)).toBe(1);
    expect(fraction(3, { min: 3, max: 3, step: 0 })).toBe(0);
    expect(angleOf(0, unit)).toBe(sweep.from);
    expect(angleOf(1, unit)).toBe(sweep.to);
    expect(angleOf(0, free)).toBe(270);
  });

  it("turns up when dragged up: the range in 200 px, ten times finer with shift", () => {
    // Half the 200 px: half the range (2).
    expect(dragged(0, -pixelsForRange / 2, free)).toBe(1);
    expect(dragged(0, -50, free)).toBe(0.5);
    expect(dragged(0, 50, free)).toBe(-0.5);
    expect(dragged(0, -50, free, true)).toBe(0.05);
    expect(dragged(0.5, -1000, unit)).toBe(1);
  });

  it("takes the arrow and Page keys, Home and End, and nothing else", () => {
    expect(keyed("ArrowUp", 0.5, unit)).toBe(0.6);
    expect(keyed("ArrowRight", 0.5, unit)).toBe(0.6);
    expect(keyed("ArrowDown", 0.5, unit)).toBe(0.4);
    expect(keyed("ArrowLeft", 0.5, unit)).toBe(0.4);
    expect(keyed("PageUp", 0, { min: 0, max: 100, step: 1 })).toBe(10);
    expect(keyed("PageDown", 50, { min: 0, max: 100, step: 1 })).toBe(40);
    expect(keyed("Home", 0.5, unit)).toBe(0);
    expect(keyed("End", 0.5, unit)).toBe(1);
    expect(keyed("a", 0.5, unit)).toBeNull();
    // No step: a hundredth of the range.
    expect(keyed("ArrowUp", 0, free)).toBe(0.02);
  });

  it("draws arcs on its circle, the long way round past half a turn", () => {
    expect(pointAt(0, 40)).toEqual({ x: 90, y: 50 });
    expect(arc(180, 270, 40)).toBe("M 10 50 A 40 40 0 0 1 50 10");
    expect(arc(sweep.from, sweep.to, 40)).toContain(" 0 1 1 ");
  });
});
