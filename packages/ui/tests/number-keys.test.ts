import { describe, expect, it } from "vite-plus/test";
import { steppedValue } from "../src/inputs/number-keys.ts";

const press = (key: string, shiftKey = false) => ({ key, shiftKey });

describe("steppedValue", () => {
  it("goes ten steps with Shift", () => {
    expect(steppedValue(120, press("ArrowUp", true))).toBe(130);
    expect(steppedValue(120, press("ArrowDown", true))).toBe(110);
    expect(steppedValue(0.5, press("ArrowUp", true), { step: 0.01 })).toBe(0.6);
  });

  it("leaves plain arrows and other keys to the field", () => {
    expect(steppedValue(120, press("ArrowUp"))).toBeNull();
    expect(steppedValue(120, press("PageUp", true))).toBeNull();
    expect(steppedValue(120, press("ArrowLeft", true))).toBeNull();
  });

  it("holds to the range, starts an empty field from 0, and never says -0", () => {
    expect(steppedValue(295, press("ArrowUp", true), { minValue: 20, maxValue: 300 })).toBe(300);
    expect(steppedValue(25, press("ArrowDown", true), { minValue: 20, maxValue: 300 })).toBe(20);
    expect(steppedValue(Number.NaN, press("ArrowUp", true))).toBe(10);
    expect(Object.is(steppedValue(10, press("ArrowDown", true)), -0)).toBe(false);
  });
});
