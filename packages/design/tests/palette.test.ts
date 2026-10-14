import { describe, expect, it } from "vite-plus/test";
import { lightDark, oklch, ramp, rampSteps } from "../src/theme/palette.ts";

const lightness = (color: string) => Number(/oklch\(([\d.]+)/.exec(color)?.[1]);
const chroma = (color: string) => Number(/oklch\([\d.]+ ([\d.]+)/.exec(color)?.[1]);

describe("an OKLCH ramp", () => {
  const blue = ramp(255, 0.17);

  it("has every step, from light to dark", () => {
    expect(Object.keys(blue).map(Number)).toEqual([...rampSteps]);
    const values = rampSteps.map((step) => lightness(blue[step]));
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeLessThan(values[i - 1]!);
  });

  it("keeps its hue and peaks in chroma mid-ramp", () => {
    for (const step of rampSteps) expect(blue[step]).toMatch(/ 255\)$/);
    expect(chroma(blue[500])).toBeGreaterThan(chroma(blue[50]));
    expect(chroma(blue[500])).toBeGreaterThan(chroma(blue[950]));
    expect(chroma(blue[500])).toBeLessThanOrEqual(0.17);
  });

  it("is grey at zero chroma", () => {
    for (const step of rampSteps) expect(chroma(ramp(0, 0)[step])).toBe(0);
  });
});

describe("colour helpers", () => {
  it("write oklch with and without alpha", () => {
    expect(oklch(0.5, 0.1, 120)).toBe("oklch(0.5 0.1 120)");
    expect(oklch(0.5, 0.1, 120, 0.25)).toBe("oklch(0.5 0.1 120 / 0.25)");
  });

  it("write light-dark", () => {
    expect(lightDark("white", "black")).toBe("light-dark(white, black)");
  });
});
