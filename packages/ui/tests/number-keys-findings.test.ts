import { describe, expect, it } from "vite-plus/test";
import { steppedValue } from "../src/inputs/number-keys.ts";

const up = { key: "ArrowUp", shiftKey: true };

describe("steppedValue findings", () => {
  it("finding 3: a step of 0.25 stays on its grid", () => {
    expect(steppedValue(0.25, up, { step: 0.25 })).toBe(2.75);
  });

  it("finding 5: a step of 0 does not throw", () => {
    expect(() => steppedValue(1, up, { step: 0 })).not.toThrow();
  });
});
