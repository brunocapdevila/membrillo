import { describe, expect, it } from "vite-plus/test";
import { luminance } from "../src/theme/contrast.ts";
import { oklch } from "../src/theme/palette.ts";
import { apart, categories, inGamut, maxChroma, type Category } from "../src/theme/categories.ts";

const labOf = ({ hue, light: [lightness, chroma] }: Category) =>
  [
    lightness,
    chroma * Math.cos((hue * Math.PI) / 180),
    chroma * Math.sin((hue * Math.PI) / 180),
  ] as const;
const nearest = (list: Category[], vision: "full" | "protan" | "deutan") => {
  let least = Infinity;
  for (const [at, one] of list.entries())
    for (const other of list.slice(at + 1))
      least = Math.min(least, apart(labOf(one), labOf(other), vision));
  return least;
};
const around = (one: number, other: number) => {
  const d = Math.abs(one - other) % 360;
  return Math.min(d, 360 - d);
};

describe("the screen's gamut", () => {
  it("shows a grey at any lightness and no colour beyond its most chroma", () => {
    expect(inGamut(0.6, 0, 0)).toBe(true);
    expect(inGamut(0.6, 0.4, 140)).toBe(false);
    for (const hue of [0, 90, 180, 270]) {
      const most = maxChroma(0.62, hue);
      expect(inGamut(0.62, most, hue)).toBe(true);
      expect(inGamut(0.62, most + 0.01, hue)).toBe(false);
    }
  });
});

describe("categories", () => {
  for (const count of [3, 6, 8]) {
    const list = categories(count, { avoid: [250] });

    it(`gives ${count} colours a screen shows, in both modes`, () => {
      expect(list).toHaveLength(count);
      for (const { hue, light, dark } of list) {
        expect(inGamut(light[0], light[1], hue)).toBe(true);
        expect(inGamut(dark[0], dark[1], hue)).toBe(true);
      }
    });

    it(`keeps ${count} apart, for eyes with and without red or green cones`, () => {
      expect(nearest(list, "full")).toBeGreaterThanOrEqual(0.07);
      expect(nearest(list, "protan")).toBeGreaterThanOrEqual(0.04);
      expect(nearest(list, "deutan")).toBeGreaterThanOrEqual(0.04);
    });

    it(`stands ${count} clear of the hue kept for meaning`, () => {
      // As clear as hues evenly round the wheel can be: at least a third of the gap between them.
      for (const { hue } of list) expect(around(hue, 250)).toBeGreaterThanOrEqual(360 / count / 3);
    });

    it(`keeps ${count} within a band of brightness (the brightest under twice the dimmest), so none shouts`, () => {
      const seen = list.map(({ hue, light }) => luminance(oklch(light[0], light[1], hue)));
      expect(Math.max(...seen) / Math.min(...seen)).toBeLessThan(2);
    });
  }

  it("gives the first ones out far apart on the wheel", () => {
    const [first, second, third] = categories(8);
    expect(around(first!.hue, second!.hue)).toBeGreaterThanOrEqual(90);
    expect(around(second!.hue, third!.hue)).toBeGreaterThanOrEqual(90);
  });

  it("is the same list each time, and none for none", () => {
    expect(categories(8, { avoid: [250] })).toEqual(categories(8, { avoid: [250] }));
    expect(categories(0)).toEqual([]);
  });

  it("writes each as a colour for either scheme", () => {
    expect(categories(1)[0]!.css).toMatch(/^light-dark\(oklch\([^)]+\), oklch\([^)]+\)\)$/);
  });
});
