import { describe, expect, it } from "vite-plus/test";
import { elevations, layeredShadow } from "../src/theme/shadows.ts";

const layersOf = (shadow: string) =>
  shadow.split(/, (?=[\d.-]+px)/).map((layer) => layer.match(/-?[\d.]+px/g)!.map(parseFloat));

describe("a layered shadow", () => {
  it("stacks one layer per step, growing away from the light", () => {
    const layers = layersOf(layeredShadow("black", elevations.high));
    expect(layers).toHaveLength(8);
    for (let i = 1; i < layers.length; i++) {
      const [x, y, blur] = layers[i]!;
      expect(y).toBeGreaterThan(layers[i - 1]![1]!);
      expect(x).toBeCloseTo(y! / 2, 0);
      expect(blur).toBeGreaterThan(y!);
    }
  });

  it("starts with a crisp contact layer and pulls the far ones in", () => {
    const layers = layersOf(layeredShadow("black", elevations.medium));
    expect(layers[0]).toEqual([0.3, 0.5, 0.6, 0]);
    expect(layers.at(-1)).toEqual([5, 10, 12.6, -2.5]);
  });

  it("tints each layer from any colour, variables included", () => {
    const shadow = layeredShadow("var(--shadow)", elevations.low);
    expect(shadow).toContain("color-mix(in oklch, var(--shadow) 34%, transparent)");
  });

  it("is a single layer when asked for one", () => {
    const layers = layersOf(
      layeredShadow("black", { layers: 1, offset: 4, opacity: 1, spread: -1 }),
    );
    expect(layers).toEqual([[2, 4, 5, 0]]);
  });

  it("never piles up to black round a window", () => {
    const { layers, opacity } = elevations.high;
    expect(1 - (1 - opacity) ** layers).toBeLessThan(0.7);
  });
});
