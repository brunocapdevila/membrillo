import { describe, expect, it } from "vite-plus/test";
import { contrast, liquid } from "../src/presets/presets.ts";
import { contrastLevelTokens, resolveTokens } from "../src/theme/tokens.ts";

const seen = (input = {}) => resolveTokens(input).color.seeThrough;

describe("a see-through window's ground", () => {
  it("is the panel's tone, a little of what is behind let through", () => {
    expect(seen().match(/\/ 0\.87\)/g)).toHaveLength(2);
    const panel = "light-dark(oklch(0.9 0 0), oklch(0.3 0 0))";
    expect(seen({ color: { role: { panel } } })).toBe(
      "light-dark(oklch(0.9 0 0 / 0.87), oklch(0.3 0 0 / 0.87))",
    );
  });

  it("lets through no less than the theme's glass", () => {
    const opacity = liquid.seeds!.glassOpacity!;
    expect(seen(liquid)).toContain(`/ ${Math.min(0.87, opacity)})`);
  });

  it("is solid in the high-contrast theme and at strong contrast", () => {
    expect(seen(contrast)).not.toContain("/");
    const strong = contrastLevelTokens({}, "strong")!;
    expect(strong.seeThrough).toBe(strong.role.panel);
    expect(contrastLevelTokens({}, "soft")!.seeThrough).toContain("/ 0.87");
  });
});
