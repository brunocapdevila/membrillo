import { describe, expect, it } from "vite-plus/test";
import { inGamut, peakOf } from "../src/theme/gamut.ts";
import {
  lightDark,
  lightnessOf,
  oklch,
  ramp,
  rampColor,
  rampHue,
  rampSteps,
} from "../src/theme/palette.ts";

const lightness = (color: string) => Number(/oklch\(([\d.]+)/.exec(color)?.[1]);
const chroma = (color: string) => Number(/oklch\([\d.]+ ([\d.]+)/.exec(color)?.[1]);
const hue = (color: string) => Number(/ ([\d.]+)\)$/.exec(color)?.[1]);

describe("an OKLCH ramp", () => {
  const blue = ramp(255, 0.17);

  it("has every step, from light to dark", () => {
    expect(Object.keys(blue).map(Number)).toEqual([...rampSteps]);
    const values = rampSteps.map((step) => lightness(blue[step]));
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeLessThan(values[i - 1]!);
  });

  it("stays near its hue and peaks in chroma mid-ramp", () => {
    for (const step of rampSteps) expect(Math.abs(hue(blue[step]) - 255)).toBeLessThanOrEqual(6);
    expect(chroma(blue[500])).toBeGreaterThan(chroma(blue[50]));
    expect(chroma(blue[500])).toBeGreaterThan(chroma(blue[950]));
    expect(chroma(blue[500])).toBeLessThanOrEqual(0.17);
  });

  it("has no step off an sRGB screen, at any hue and however vivid its seed", () => {
    for (let at = 0; at < 360; at += 15)
      for (const seed of [0.012, 0.17, 0.3])
        for (const step of rampSteps) {
          const color = ramp(at, seed)[step];
          expect(inGamut(lightness(color), chroma(color), hue(color)), color).toBe(true);
        }
  });

  it("peaks where its hue is vivid: a yellow in its lights, a blue lower", () => {
    const most = (at: number) => {
      const made = ramp(at, 0.3);
      return rampSteps.reduce((best, step) =>
        chroma(made[step]) > chroma(made[best]) ? step : best,
      );
    };
    expect(peakOf(100)[0]).toBeGreaterThan(0.9);
    expect(peakOf(265)[0]).toBeLessThan(0.55);
    expect(lightnessOf[most(100)]).toBeGreaterThan(lightnessOf[most(265)]);
    // A yellow's tints carry more of its colour than its shades; a blue's the other way.
    const yellow = ramp(100, 0.16);
    expect(chroma(yellow[200])).toBeGreaterThan(chroma(yellow[800]));
    const violet = ramp(265, 0.16);
    expect(chroma(violet[800])).toBeGreaterThan(chroma(violet[200]));
  });

  it("moves by a hair when its seed's hue does, at the screen's primaries too", () => {
    for (let at = 0; at < 360; at += 0.5)
      for (const step of rampSteps)
        expect(
          Math.abs(chroma(ramp(at, 0.17)[step]) - chroma(ramp(at + 0.02, 0.17)[step])),
          `${at} ${step}`,
        ).toBeLessThan(0.002);
  });

  it("leans towards yellow in its lights and away in its darks, a few degrees", () => {
    // A red: orange tints, crimson shades.
    expect(rampHue(25, 0.975)).toBeGreaterThan(25);
    expect(rampHue(25, 0.22)).toBeLessThan(25);
    // A green: lime tints, teal shades.
    expect(rampHue(150, 0.975)).toBeLessThan(150);
    expect(rampHue(150, 0.22)).toBeGreaterThan(150);
    // A yellow stays put, and no hue leans at the middle.
    expect(rampHue(100, 0.975)).toBeCloseTo(100, 5);
    expect(rampHue(25, 0.6)).toBeCloseTo(25, 5);
    for (let at = 0; at < 360; at += 10)
      for (const step of rampSteps) {
        const turned = Math.abs(rampHue(at, lightnessOf[step]) - at);
        expect(Math.min(turned, 360 - turned)).toBeLessThanOrEqual(6);
      }
    // Off the steps too: a fill solved along the ramp is the ramp's.
    expect(hue(rampColor(25, 0.19, 0.5))).toBeLessThan(25);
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
