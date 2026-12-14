import { describe, expect, test } from "vite-plus/test";
import { nearestPreset, presetStep } from "../src/inputs/number-keys.ts";

const turns = [15, 45, 90];

describe("presetStep", () => {
  test("goes to the next preset up or down, null past the ends", () => {
    expect(presetStep(15, 1, turns)).toBe(45);
    expect(presetStep(45, -1, turns)).toBe(15);
    expect(presetStep(90, 1, turns)).toBeNull();
    expect(presetStep(15, -1, turns)).toBeNull();
  });

  test("from between two, goes to the one on that side; presets in any order", () => {
    expect(presetStep(30, 1, [90, 15, 45])).toBe(45);
    expect(presetStep(30, -1, [90, 15, 45])).toBe(15);
  });

  test("from no number, the smallest", () => {
    expect(presetStep(Number.NaN, 1, turns)).toBe(15);
  });
});

describe("nearestPreset", () => {
  test("lands on the nearest, the smaller on a tie", () => {
    expect(nearestPreset(40, turns)).toBe(45);
    expect(nearestPreset(30, turns)).toBe(15);
    expect(nearestPreset(1000, turns)).toBe(90);
    expect(nearestPreset(0.3, [1, 0.5, 0.25])).toBe(0.25);
  });

  test("no number is the smallest; no presets leave the value", () => {
    expect(nearestPreset(Number.NaN, turns)).toBe(15);
    expect(nearestPreset(7, [])).toBe(7);
  });
});
