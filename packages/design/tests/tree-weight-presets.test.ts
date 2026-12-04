import { describe, expect, it } from "vite-plus/test";
import { presets } from "../src/presets/presets.ts";
import { resolveTokens } from "../src/theme/tokens.ts";

describe("tree rows' weight under presets that raise text weight", () => {
  for (const name of ["contrast", "hardware"] as const)
    it(`${name}: a tree row's weight (extralight) is not lighter than the stock one relative to regular`, () => {
      const tokens = resolveTokens(presets[name]);
      const stock = resolveTokens({});
      const raised = Number(tokens.font.weight.regular) - Number(stock.font.weight.regular);
      expect(raised).toBeGreaterThan(0);
      // A preset that raises regular text should raise the rows' weight with it.
      expect(Number(tokens.font.weight.extralight)).toBeGreaterThanOrEqual(
        Number(stock.font.weight.extralight) + raised,
      );
    });
});
