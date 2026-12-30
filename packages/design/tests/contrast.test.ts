import { describe, expect, it } from "vite-plus/test";
import {
  alphaOf,
  fromHex,
  mix,
  readableOn,
  contrastRatio,
  flatten,
  lightnessFor,
  luminance,
  sidesOf,
} from "../src/theme/contrast.ts";
import { rampColor } from "../src/theme/palette.ts";
import { presets } from "../src/presets/presets.ts";
import {
  contrastLevels,
  contrastLevelTokens,
  resolveTokens,
  roleNames,
  type DesignSystemInput,
  type Intent,
} from "../src/theme/tokens.ts";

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

  it("flattens a translucent colour over another as the browser blends it", () => {
    // Half white over black is sRGB's middle grey, luminance 0.214.
    expect(luminance(flatten("oklch(1 0 0 / 0.5)", "oklch(0 0 0)"))).toBeCloseTo(0.214, 2);
    expect(luminance(flatten("oklch(0.6 0.1 30)", "oklch(0 0 0)"))).toBeCloseTo(
      luminance("oklch(0.6 0.1 30)"),
      4,
    );
    expect(luminance(flatten("oklch(0.6 0.1 30 / 0)", "oklch(1 0 0)"))).toBeCloseTo(1, 4);
    // Near black, on sRGB's linear toe: a fifth of a grey of luminance 0.000125 over black.
    expect(luminance(flatten("oklch(0.05 0 0 / 0.2)", "oklch(0 0 0)"))).toBeCloseTo(0.000025, 6);
  });

  it("reads an alpha as a number or a percentage, and refuses one it cannot read", () => {
    expect(alphaOf("oklch(0.5 0.1 200)")).toBe(1);
    expect(alphaOf("oklch(0.5 0.1 200 / 0.8)")).toBe(0.8);
    expect(alphaOf("oklch(0.5 0.1 200/0.8)")).toBe(0.8);
    expect(alphaOf("oklch(0.5 0.1 200 / 80%)")).toBe(0.8);
    expect(() => alphaOf("oklch(0.5 0.1 200 / var(--a))")).toThrow(/Unreadable alpha/);
  });

  it("reads #rrggbb as oklch, and refuses other forms", () => {
    expect(fromHex("#ffffff")).toMatch(/^oklch\(1\.0000\d /);
    expect(fromHex("#000000")).toBe("oklch(0.00000 0.00000 0.000)");
    expect(luminance(fromHex("#808080"))).toBeCloseTo(0.2159, 3);
    expect(() => fromHex("#fff")).toThrow(/Not a #rrggbb/);
  });

  it("mixes two colours as the browser blends them", () => {
    expect(luminance(mix("oklch(0 0 0)", "oklch(1 0 0)", 0.5))).toBeCloseTo(0.214, 2);
    expect(luminance(mix("oklch(0 0 0)", "oklch(1 0 0)", 0))).toBeCloseTo(0, 4);
  });

  it("moves text in lightness only as far as it must to read, or says it cannot", () => {
    const paper = ["oklch(0.97 0.01 90)", "oklch(0.93 0.01 90)"];
    const grey = "oklch(0.6 0.03 220)";
    const darker = readableOn(grey, paper, 4.5);
    expect(darker).toMatch(/ 0\.03 220\)$/);
    for (const background of paper)
      expect(contrastRatio(darker, background)).toBeGreaterThanOrEqual(4.5);
    // Already readable: unchanged. Light text on dark: made lighter.
    expect(readableOn("oklch(0.2 0 0)", paper, 4.5)).toBe("oklch(0.2 0 0)");
    const night = ["oklch(0.2 0.02 260)"];
    expect(luminance(readableOn("oklch(0.5 0.05 260)", night, 7))).toBeGreaterThan(
      luminance("oklch(0.5 0.05 260)"),
    );
    expect(() => readableOn("oklch(0.5 0 0)", ["oklch(0.5 0 0)"], 30)).toThrow(/No lightness/);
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

  it("keeps every text level at AA on amarila's selected rows", () => {
    const { color } = resolveTokens(presets.amarila);
    const selected = sidesOf(color.intent.accent.surface);
    for (const text of [color.fg, color.fgMuted, color.fgSubtle, color.intent.accent.text])
      for (const side of [0, 1] as const)
        expect(contrastRatio(sidesOf(text)[side], selected[side])).toBeGreaterThanOrEqual(4.5);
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

      it("keeps body, muted and subtle text at their ratios on every role", () => {
        // A theme whose surfaces are set outright has the canvas tiles always drew under them, a
        // blend towards black no text level was ever promised on: its three own surfaces are.
        const roles = roleNames.filter((name) => !input.color?.surface || name !== "canvas");
        for (const role of roles.map((name) => tokens.color.role[name]))
          for (const side of [0, 1] as const) {
            const on = (text: string) => contrastRatio(sidesOf(text)[side], sidesOf(role)[side]);
            expect(on(tokens.color.fg)).toBeGreaterThanOrEqual(7);
            expect(on(tokens.color.fgMuted)).toBeGreaterThanOrEqual(4.5);
            expect(on(tokens.color.fgSubtle)).toBeGreaterThanOrEqual(3);
          }
      });

      // A theme whose surfaces are set outright keeps the ramp's hint: none is solved on any colour.
      if (
        !input.color?.surface &&
        !input.color?.role &&
        !input.color?.fgSubtle &&
        !input.color?.text
      )
        for (const level of ["soft", "normal", "strong"] as const)
          it(`reads the three text levels at their ratios where each is drawn, at ${level} contrast`, () => {
            const seed = input.seeds?.contrast ?? 1;
            const { text, role } = resolveTokens({
              ...input,
              seeds: { ...input.seeds, contrast: seed * contrastLevels[level] },
            }).color;
            for (const side of [0, 1] as const) {
              const on = (level: string, name: (typeof roleNames)[number]) =>
                contrastRatio(sidesOf(level)[side], sidesOf(role[name])[side]);
              for (const name of roleNames) {
                expect(on(text.primary, name)).toBeGreaterThanOrEqual(7);
                expect(on(text.secondary, name)).toBeGreaterThanOrEqual(4.5);
              }
              // No hint is drawn on the canvas: the bars' text is secondary.
              for (const name of ["well", "panel", "raised"] as const) {
                expect(on(text.hint, name)).toBeGreaterThanOrEqual(4.5);
                // Still the quietest of the three.
                expect(on(text.hint, name)).toBeLessThanOrEqual(on(text.secondary, name));
              }
            }
          });

      it("moves nothing by a contrast level in a theme whose surfaces are its own", () => {
        const moved = contrastLevelTokens(input, "strong");
        if (input.color?.surface || input.color?.role) expect(moved).toBeNull();
        else expect(moved?.role.panel).not.toBe(tokens.color.role.panel);
      });

      it("keeps an overlay above the raised surface", () => {
        for (const side of [0, 1] as const)
          expect(luminance(sidesOf(tokens.color.overlay)[side])).toBeGreaterThan(
            luminance(sidesOf(tokens.color.role.raised)[side]),
          );
      });

      // A theme whose surfaces are set outright keeps its own colours as roles: no order promised.
      if (!input.color?.surface)
        for (const contrast of [0, 0.6, 1, 1.5, 3])
          it(`parts the four roles in their order, sunk the darker in both modes, at contrast ${contrast}`, () => {
            const { role, fg, fgMuted } = resolveTokens({
              ...input,
              seeds: { ...input.seeds, contrast },
            }).color;
            for (const side of [0, 1] as const) {
              const tones = roleNames.map((name) => sidesOf(role[name])[side]);
              for (let i = 1; i < tones.length; i++) {
                expect(luminance(tones[i]!)).toBeGreaterThan(luminance(tones[i - 1]!));
                expect(contrastRatio(tones[i]!, tones[i - 1]!)).toBeGreaterThanOrEqual(1.03);
              }
              for (const tone of tones) {
                expect(contrastRatio(sidesOf(fg)[side], tone)).toBeGreaterThanOrEqual(7);
                expect(contrastRatio(sidesOf(fgMuted)[side], tone)).toBeGreaterThanOrEqual(4.5);
              }
            }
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

      // Glass: what floats lets the page through. On the app's own surfaces it reads as an
      // overlay does; over anything at all (black or white behind it), body text still at AA.
      it("keeps text on glass readable over every surface, and over anything", () => {
        const on = (fg: string, glass: string, behind: string) =>
          contrastRatio(fg, flatten(glass, behind));
        for (const side of [0, 1] as const) {
          const glass = sidesOf(tokens.color.glass)[side];
          const fg = sidesOf(tokens.color.fg)[side];
          const muted = sidesOf(tokens.color.fgMuted)[side];
          const subtle = sidesOf(tokens.color.fgSubtle)[side];
          for (const surface of Object.values(tokens.color.surface)) {
            const behind = sidesOf(surface)[side];
            expect(on(fg, glass, behind)).toBeGreaterThanOrEqual(7);
            expect(on(muted, glass, behind)).toBeGreaterThanOrEqual(4.5);
            expect(on(subtle, glass, behind)).toBeGreaterThanOrEqual(3);
          }
          // Over anything, body text; muted text can fade over a backdrop of the other mode's lightness.
          const seeThrough = sidesOf(tokens.color.seeThrough)[side];
          for (const behind of ["oklch(0 0 0)", "oklch(1 0 0)"]) {
            expect(on(fg, glass, behind)).toBeGreaterThanOrEqual(4.5);
            expect(on(fg, seeThrough, behind)).toBeGreaterThanOrEqual(4.5);
          }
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
