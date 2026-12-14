import { expect, it } from "vite-plus/test";
import { draggedAmount, pixelsForRange, reach } from "../src/inputs/knob-model.ts";

/** What moves a knob besides the hand, drawn as the span it reaches. */

it("an LFO swings around the value, an envelope pushes one way, several add up", () => {
  expect(reach(0.5, [{ amount: 0.25, polarity: "bipolar" }])).toEqual([0.25, 0.75]);
  expect(reach(0.5, [{ amount: 0.25, polarity: "unipolar" }])).toEqual([0.5, 0.75]);
  expect(reach(0.5, [{ amount: -0.25, polarity: "unipolar" }])).toEqual([0.25, 0.5]);
  // A negative LFO swings as wide.
  expect(reach(0.5, [{ amount: -0.1, polarity: "bipolar" }])).toEqual([0.4, 0.6]);
  const [low, high] = reach(0.5, [
    { amount: 0.1, polarity: "bipolar" },
    { amount: 0.2, polarity: "unipolar" },
  ]);
  expect(low).toBeCloseTo(0.4);
  expect(high).toBeCloseTo(0.8);
});

it("reaches no further than the knob's travel", () => {
  expect(reach(0.9, [{ amount: 0.5, polarity: "bipolar" }])).toEqual([0.4, 1]);
  expect(reach(0.1, [{ amount: -0.5, polarity: "unipolar" }])).toEqual([0, 0.1]);
  expect(reach(0.3, [])).toEqual([0.3, 0.3]);
});

it("drags an amount up for more, ten times finer with shift, held to ±1", () => {
  expect(draggedAmount(0.25, -pixelsForRange / 4)).toBeCloseTo(0.5);
  expect(draggedAmount(0.25, -pixelsForRange / 4, true)).toBeCloseTo(0.275);
  expect(draggedAmount(0.25, pixelsForRange * 2)).toBe(-1);
  expect(draggedAmount(0.9, -pixelsForRange)).toBe(1);
});
