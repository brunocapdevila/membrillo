import { describe, expect, it } from "vite-plus/test";
import { nudgedValue } from "../src/inputs/number-keys.ts";

const up = { key: "ArrowUp", shiftKey: false };
const down = { key: "ArrowDown", shiftKey: false };

describe("nudgedValue", () => {
  it("moves by the nudge, ten times as far with Shift", () => {
    expect(nudgedValue(0.05, up, 0.01)).toBe(0.06);
    expect(nudgedValue(0.05, down, 0.01)).toBe(0.04);
    expect(nudgedValue(0.05, { ...up, shiftKey: true }, 0.01)).toBe(0.15);
  });

  it("keeps a value between two nudges off any grid", () => {
    expect(nudgedValue(0.055, up, 0.01)).toBe(0.065);
    expect(nudgedValue(0.501, down, 0.05, { minValue: 0.001 })).toBe(0.451);
  });

  it("drops a 32-bit float's noise", () => {
    expect(nudgedValue(Math.fround(0.05), up, 0.01)).toBe(0.06);
    expect(nudgedValue(0.1, up, 0.2)).toBe(0.3);
  });

  it("goes ten nudges by Page Up and Page Down", () => {
    expect(nudgedValue(0.055, { key: "PageUp", shiftKey: false }, 0.01)).toBe(0.155);
    expect(nudgedValue(0.055, { key: "PageDown", shiftKey: false }, 0.01)).toBe(-0.045);
  });

  it("is held to its range, and never -0", () => {
    expect(nudgedValue(0.995, up, 0.01, { maxValue: 1 })).toBe(1);
    expect(nudgedValue(0.005, down, 0.01, { minValue: 0 })).toBe(0);
    expect(Object.is(nudgedValue(0.01, down, 0.01), 0)).toBe(true);
  });

  it("starts from 0 with no number, and leaves other keys and no nudge to the field", () => {
    expect(nudgedValue(Number.NaN, up, 0.01)).toBe(0.01);
    expect(nudgedValue(1, { key: "Home", shiftKey: false }, 0.01)).toBeNull();
    expect(nudgedValue(1, up, 0)).toBeNull();
  });
});
