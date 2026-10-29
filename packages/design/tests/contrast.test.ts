import { describe, expect, it } from "vite-plus/test";
import { contrastRatio, lightnessFor, luminance, sidesOf } from "../src/theme/contrast.ts";
import { rampColor } from "../src/theme/palette.ts";
import { presets } from "../src/presets/presets.ts";
import { resolveTokens, type DesignSystemInput, type Intent } from "../src/theme/tokens.ts";

const intents: Intent[] = ["accent", "danger", "warning", "success", "info"];

/** The worst contrast of a text token over every surface, in both modes. */
function worstOnSurfaces(tokens: ReturnType<typeof resolveTokens>, text: string) {
  let worst = Infinity;
  for (const surface of Object.values(tokens.color.surface))
    for (const side of [0, 1] as const)
      worst = Math.min(worst, contrastRatio(sidesOf(text)[side], sidesOf(surface)[side]));
  return worst;
}

describe("contrast", () => {
  it("measures black on white as 21 and a colour on itself as 1", () => {
    expect(contrastRatio("oklch(0 0 0)", "oklch(1 0 0)")).toBeCloseTo(21, 1);
    expect(contrastRatio("oklch(0.5 0.1 200)", "oklch(0.5 0.1 200)")).toBe(1);
  });

  it("darkens a fill along its ramp only as far as its text needs, or says it cannot", () => {
    const white = "oklch(0.99 0 0)";
    const along = (lightness: number) => rampColor(255, 0.17, lightness);
    const lightness = lightnessFor(white, 0.62, along, 4.5);
    expect(lightness).toBeLessThan(0.62);
    expect(contrastRatio(white, along(lightness))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(white, along(lightness + 0.005))).toBeLessThan(4.5);
    expect(lightnessFor(white, 0.4, along, 4.5)).toBe(0.4);
    expect(() => lightnessFor(white, 0.62, along, 30)).toThrow(/No lightness under 0.62/);
  });

  it("refuses colours it cannot read", () => {
    expect(() => contrastRatio("#fff", "oklch(0 0 0)")).toThrow(/Not an oklch/);
  });

  it("splits light-dark values into their two sides", () => {
    expect(sidesOf("light-dark(oklch(1 0 0), oklch(0 0 0))")).toEqual([
      "oklch(1 0 0)",
      "oklch(0 0 0)",
    ]);
    expect(sidesOf("oklch(1 0 0)")).toEqual(["oklch(1 0 0)", "oklch(1 0 0)"]);
  });

  // The stock system and two others: the guarantees hold for any seeds.
  const systems: [string, DesignSystemInput][] = [
    ["stock", {}],
    ["warm", { seeds: { neutralHue: 60, accentHue: 40 } }],
    ["green", { seeds: { neutralHue: 150, accentHue: 145, neutralChroma: 0.02 } }],
    ...Object.entries(presets),
  ];
  for (const [name, input] of systems) {
    describe(`the ${name} design system`, () => {
      const tokens = resolveTokens(input);

      it("keeps body text at AAA (7:1) on every surface", () => {
        expect(worstOnSurfaces(tokens, tokens.color.fg)).toBeGreaterThanOrEqual(7);
      });

      it("keeps muted text at AA (4.5:1) on every surface", () => {
        expect(worstOnSurfaces(tokens, tokens.color.fgMuted)).toBeGreaterThanOrEqual(4.5);
      });

      it("keeps subtle text at 3:1, for large text and hints, on every surface", () => {
        expect(worstOnSurfaces(tokens, tokens.color.fgSubtle)).toBeGreaterThanOrEqual(3);
      });

      it("keeps overlays opaque, and clear of every surface they float over", () => {
        const [light, dark] = sidesOf(tokens.color.overlay);
        expect(light).not.toContain("/");
        expect(dark).not.toContain("/");
        const surfaces = Object.values(tokens.color.surface).map(sidesOf);
        for (const surface of surfaces) {
          expect(luminance(light)).toBeGreaterThan(luminance(surface[0]));
          expect(luminance(dark)).toBeGreaterThan(luminance(surface[1]));
        }
      });

      it("keeps body text at AAA and muted text at AA on an overlay", () => {
        for (const side of [0, 1] as const) {
          const overlay = sidesOf(tokens.color.overlay)[side];
          expect(contrastRatio(sidesOf(tokens.color.fg)[side], overlay)).toBeGreaterThanOrEqual(7);
          expect(
            contrastRatio(sidesOf(tokens.color.fgMuted)[side], overlay),
          ).toBeGreaterThanOrEqual(4.5);
        }
      });

      // A menu item's description and a palette item's category: muted on the menu, the fill's
      // text colour on a focused item.
      it("keeps a menu item's second text at AA, on the menu and on a focused item", () => {
        const { accent } = tokens.color.intent;
        for (const side of [0, 1] as const) {
          const on = (fg: string, bg: string) =>
            contrastRatio(sidesOf(fg)[side], sidesOf(bg)[side]);
          expect(on(tokens.color.fgMuted, tokens.color.overlay)).toBeGreaterThanOrEqual(4.5);
          expect(on(accent.onSolid, accent.solid)).toBeGreaterThanOrEqual(4.5);
        }
      });

      for (const intent of intents)
        it(`keeps ${intent} text readable on its fill and its surface`, () => {
          const colors = tokens.color.intent[intent];
          for (const side of [0, 1] as const) {
            const on = (fg: string, bg: string) =>
              contrastRatio(sidesOf(fg)[side], sidesOf(bg)[side]);
            // A fill carries text (a button, a focused menu item): AA, hovered and pressed too.
            for (const fill of [colors.solid, colors.solidHover, colors.solidActive])
              expect(on(colors.onSolid, fill)).toBeGreaterThanOrEqual(4.5);
            expect(on(colors.text, colors.surface)).toBeGreaterThanOrEqual(4.5);
          }
        });
    });
  }
});
