import {
  assignVars,
  createGlobalTheme,
  createTheme,
  fallbackVar,
  globalStyle,
} from "@vanilla-extract/css";
import { densityScale, vars } from "./contract.css.ts";
import { resolveTokens, type DesignSystemInput, type Refs } from "./tokens.ts";

/**
 * Making a design system: call these from a `.css.ts` file. Whatever the input
 * leaves out falls back to the stock tokens.
 */

/** Shadows and spacing refer to the theme's own variables, so overriding one moves the rest. */
const themeRefs: Refs = {
  shadowColor: vars.color.shadow,
  edgeHighlight: vars.color.edgeHighlight,
  densityScale: fallbackVar(densityScale, "1"),
};

/** Motion stops for those who ask for less of it. */
function reduceMotion(selector: string) {
  globalStyle(selector, {
    "@media": {
      "(prefers-reduced-motion: reduce)": {
        vars: assignVars(vars.motion.duration, { fast: "0ms", normal: "0ms", slow: "0ms" }),
      },
    },
  });
}

/** A design system as a class: apply it to any element to theme what is inside. */
export function createDesignSystem(input: DesignSystemInput = {}, debugId?: string): string {
  const className = createTheme(vars, resolveTokens(input, themeRefs), debugId);
  reduceMotion(`.${className}`);
  return className;
}

/**
 * A design system on a global selector, following the operating system's light
 * or dark preference. The default, `:where(:root)`, weighs nothing, so a design
 * system, colour mode or density class on the root still wins.
 */
export function createGlobalDesignSystem(
  input: DesignSystemInput = {},
  selector = ":where(:root)",
) {
  createGlobalTheme(selector, vars, resolveTokens(input, themeRefs));
  globalStyle(selector, { colorScheme: "light dark" });
  reduceMotion(selector);
}
