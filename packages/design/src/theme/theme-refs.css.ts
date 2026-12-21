import { fallbackVar } from "@vanilla-extract/css";
import { cornerFit, densityScale, vars } from "./contract.css.ts";
import type { Refs } from "./tokens.ts";

/**
 * Shadows and spacing refer to the theme's own variables, so overriding one
 * moves the rest. A `.css.ts` file, so `fallbackVar` runs at build time and
 * `inlineDesignSystem` ships these strings, not vanilla-extract's compiler.
 */
export const themeRefs: Refs = {
  shadowColor: vars.color.shadow,
  edgeHighlight: vars.color.edgeHighlight,
  densityScale: fallbackVar(densityScale, "1"),
  cornerFit: fallbackVar(cornerFit, "1"),
};
