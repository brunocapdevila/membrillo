import { describe, expect, it } from "vite-plus/test";
import { resolveTokens, stockTokens } from "../src/theme/tokens.ts";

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
    expect(tokens.color.palette.accent[500]).toMatch(/ 20\)$/);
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
      },
    );
    expect(tokens.shadow.medium).toContain("var(--shadow)");
    expect(tokens.shadow.medium).toMatch(/^inset 0 1px 0 0 var\(--edge\)/);
    expect(tokens.space["2"]).toBe("calc(8px * var(--density))");
    expect(tokens.size.control.md).toBe("calc(26px * var(--density))");
    expect(tokens.font.size.control).toBe(
      "max(11px, calc(0.8125rem * (0.5 + 0.5 * var(--density))))",
    );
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
});
