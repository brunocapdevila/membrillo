import { fallbackVar } from "@vanilla-extract/css";
import { densityScale, vars } from "./contract.css.ts";
import type { Refs } from "./tokens.ts";

/** Shadows and spacing refer to the theme's own variables, so overriding one moves the rest. */
export const themeRefs: Refs = {
  shadowColor: vars.color.shadow,
  edgeHighlight: vars.color.edgeHighlight,
  densityScale: fallbackVar(densityScale, "1"),
};
