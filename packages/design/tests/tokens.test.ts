import { describe, expect, it } from "vite-plus/test";
import { literalRefs, resolveTokens, stockTokens } from "../src/theme/tokens.ts";

describe("a design system", () => {
  it("falls back to stock for whatever it leaves out", () => {
    const tokens = resolveTokens({ font: { family: { ui: "Inter" } }, radius: { md: "3px" } });
    expect(tokens.font.family.ui).toBe("Inter");
    expect(tokens.font.family.mono).toBe(stockTokens.font.family.mono);
    expect(tokens.radius.md).toBe("3px");
    expect(tokens.radius.lg).toBe(stockTokens.radius.lg);
    expect(tokens.color).toEqual(stockTokens.color);
  });

  it("regenerates the colours of a changed seed, and only those", () => {
    const tokens = resolveTokens({ seeds: { accentHue: 20 } });
    // Within the ramp's lean of its seed (a few degrees along the ramp).
    expect(Number(/ ([\d.]+)\)$/.exec(tokens.color.palette.accent[500])?.[1])).toBeCloseTo(20, 0);
    expect(tokens.color.intent.accent).not.toEqual(stockTokens.color.intent.accent);
    expect(tokens.color.palette.neutral).toEqual(stockTokens.color.palette.neutral);
    expect(tokens.color.surface).toEqual(stockTokens.color.surface);
  });

  it("skips what is left undefined, and takes keys stock does not have", () => {
    const input = { font: undefined, radius: { huge: "40px" } };
    const tokens = resolveTokens(input as unknown as Parameters<typeof resolveTokens>[0]);
    expect(tokens.font).toEqual(stockTokens.font);
    expect((tokens.radius as Record<string, string>).huge).toBe("40px");
  });

  it("lets a token set outright win over its seed", () => {
    const tokens = resolveTokens({ seeds: { accentHue: 20 }, color: { focusRing: "hotpink" } });
    expect(tokens.color.focusRing).toBe("hotpink");
  });

  it("follows the colour scheme in every semantic colour", () => {
    expect(stockTokens.color.fg).toMatch(/^light-dark\(/);
    for (const surface of Object.values(stockTokens.color.surface))
      expect(surface).toMatch(/^light-dark\(/);
  });

  it("builds shadows and spacing on the given references", () => {
    const tokens = resolveTokens(
      {},
      {
        shadowColor: "var(--shadow)",
        edgeHighlight: "var(--edge)",
        densityScale: "var(--density)",
        cornerFit: "var(--fit)",
      },
    );
    expect(tokens.shadow.medium).toContain("var(--shadow)");
    expect(tokens.shadow.medium).toMatch(/^inset 0 1px 0 0 var\(--edge\)/);
    expect(tokens.space["2"]).toBe("calc(8px * var(--density))");
    expect(tokens.radius.lg).toBe("calc(8px * var(--fit))");
    expect(tokens.radius.full).toBe("9999px");
    const set = resolveTokens(
      { radius: { md: "6px", full: "50%" } },
      { ...literalRefs, cornerFit: "var(--fit)" },
    );
    expect(set.radius.md).toBe("calc(6px * var(--fit))");
    expect(set.radius.full).toBe("50%");
    expect(tokens.size.control.md).toBe("calc(26px * var(--density))");
    expect(tokens.size.row).toBe("max(24px, calc(28px * var(--density)))");
    expect(tokens.font.size.control).toBe(
      "max(12px, calc(0.8125rem * (0.5 + 0.5 * var(--density))))",
    );
  });

  it("draws every corner as a squircle a step larger by default; another shape set alone at its radius", () => {
    expect(stockTokens.corner).toEqual({ shape: "squircle", scale: "1.5" });
    expect(stockTokens.radius.lg).toBe("8px");
    expect(resolveTokens({ corner: { shape: "round" } }).corner.scale).toBe("1");
    expect(resolveTokens({ corner: { shape: "superellipse(3)" } }).corner.scale).toBe("1");
    expect(resolveTokens({ corner: { shape: "squircle" } }).corner.scale).toBe("1.5");
    expect(resolveTokens({ corner: { shape: "bevel", scale: "0.5" } }).corner.scale).toBe("0.5");
  });

  it("orders surfaces by nesting: darker in light mode, lighter in dark", () => {
    const sides = (color: string) =>
      [...color.matchAll(/oklch\(([\d.]+)/g)].map((match) => Number(match[1]));
    const levels = Object.values(stockTokens.color.surface).map(sides);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]![0]).toBeLessThan(levels[i - 1]![0]!);
      expect(levels[i]![1]).toBeGreaterThan(levels[i - 1]![1]!);
    }
  });

  it("takes any colour as a surface set outright: its roles are its own, the canvas mixed by the browser", () => {
    for (const ground of ["#f5f5f5", "light-dark(#fff, #111)", "var(--my-ground)"]) {
      const { role } = resolveTokens({ color: { surface: { "0": ground } } }).color;
      expect(role.well).toBe(ground);
      expect(role.canvas).toBe(
        `light-dark(color-mix(in oklch, ${ground}, black 8%), color-mix(in oklch, ${ground}, black 38%))`,
      );
    }
  });

  it("makes glass the overlay, opaque in stock and at the glassOpacity seed otherwise", () => {
    expect(stockTokens.color.glass).toBe(stockTokens.color.overlay);
    const glass = resolveTokens({ seeds: { glassOpacity: 0.8, neutralHue: 60 } }).color.glass;
    // White in light mode, the neutral hue in dark, both at the seed's opacity.
    expect(glass).toMatch(/^light-dark\(oklch\(1 0 0 \/ 0\.8\), oklch\([^)]* 60 \/ 0\.8\)\)$/);
  });

  it("gives an overlay set outright to the glass, unless the glass is set too", () => {
    const overlay = "light-dark(oklch(1 0 0), oklch(0.385 0.021 195))";
    expect(resolveTokens({ color: { overlay } }).color.glass).toBe(overlay);
    expect(resolveTokens({ color: { overlay }, seeds: { glassOpacity: 0.5 } }).color.glass).toBe(
      "light-dark(oklch(1 0 0 / 0.5), oklch(0.385 0.021 195 / 0.5))",
    );
    expect(resolveTokens({ color: { overlay, glass: "oklch(0 0 0)" } }).color.glass).toBe(
      "oklch(0 0 0)",
    );
  });

  it("gives a border set outright to the glass's edge, unless the edge is set too", () => {
    expect(stockTokens.color.glassEdge).toBe(stockTokens.color.border);
    const border = "oklch(0.5 0 0)";
    expect(resolveTokens({ color: { border } }).color.glassEdge).toBe(border);
    expect(resolveTokens({ color: { border, glassEdge: "red" } }).color.glassEdge).toBe("red");
  });

  it("tints shadows only faintly, however tinted the neutrals", () => {
    const chromas = (value: string) =>
      [...value.matchAll(/oklch\([\d.]+ ([\d.]+) /g)].map((match) => Number(match[1]));
    const tinted = resolveTokens({ seeds: { neutralChroma: 0.06 } }).color.shadow;
    for (const chroma of chromas(tinted)) expect(chroma).toBeLessThanOrEqual(0.015);
    // A near-grey theme keeps its own faint tint.
    expect(chromas(stockTokens.color.shadow)).toEqual([0.015, 0.012]);
  });
});

describe("text levels under their two names", () => {
  it("keeps each name's own value when a theme sets both", () => {
    const { fgSubtle, text } = resolveTokens({
      color: { fgSubtle: "red", text: { hint: "blue" } },
    }).color;
    expect([fgSubtle, text.hint]).toEqual(["red", "blue"]);
  });

  it("carries one name's value to the other when a theme sets one", () => {
    expect(resolveTokens({ color: { fgSubtle: "red" } }).color.text.hint).toBe("red");
    expect(resolveTokens({ color: { text: { hint: "blue" } } }).color.fgSubtle).toBe("blue");
    expect(resolveTokens({ color: { fg: "black" } }).color.text.primary).toBe("black");
  });

  it("solves a hint for a neutral hue turned back", () => {
    expect(() => resolveTokens({ seeds: { neutralHue: -30 } })).not.toThrow();
  });
});

describe("dark's chroma", () => {
  const parts = (color: string, mode: "light" | "dark") => {
    const [light, dark] = /light-dark\((oklch\([^)]*\)), (oklch\([^)]*\))\)/.exec(color)!.slice(1);
    const [, lightness, chroma] = /oklch\(([\d.]+) ([\d.]+)/.exec(
      mode === "light" ? light! : dark!,
    )!;
    return { lightness: Number(lightness), chroma: Number(chroma) };
  };

  it("is a share of light's on fills, text and borders, and leaves light alone", () => {
    const full = resolveTokens({ seeds: { darkChroma: 1 } }).color.intent;
    const stock = stockTokens.color.intent;
    for (const name of ["accent", "danger", "warning", "success", "info"] as const)
      for (const part of ["solid", "solidHover", "solidActive", "text", "border"] as const) {
        expect(parts(stock[name][part], "light")).toEqual(parts(full[name][part], "light"));
        expect(parts(stock[name][part], "dark").chroma, `${name} ${part}`).toBeLessThan(
          parts(full[name][part], "dark").chroma,
        );
      }
  });

  it("at 0 leaves dark's intents grey, and its fills still read", () => {
    const grey = resolveTokens({ seeds: { darkChroma: 0 } }).color.intent;
    expect(parts(grey.accent.solid, "dark").chroma).toBe(0);
    expect(parts(grey.accent.text, "dark").chroma).toBe(0);
    expect(parts(grey.accent.solid, "light").chroma).toBeGreaterThan(0.1);
  });

  it("is kept to a share: over 1 is 1, under 0 is 0, undefined is stock's", () => {
    const of = (darkChroma: number | undefined) =>
      resolveTokens({ seeds: { darkChroma } as never }).color.intent.accent.solid;
    expect(of(1.2)).toBe(of(1));
    expect(of(-0.5)).toBe(of(0));
    expect(of(undefined)).toBe(stockTokens.color.intent.accent.solid);
    expect(of(Number.NaN)).toBe(stockTokens.color.intent.accent.solid);
  });
});
