import { assignVars, createGlobalTheme, createTheme, globalStyle } from "@vanilla-extract/css";
import { vars } from "./contract.css.ts";
import { themeRefs } from "./theme-refs.css.ts";
import { resolveTokens, type DesignSystemInput } from "./tokens.ts";

/**
 * Making a design system: call these from a `.css.ts` file. Whatever the input
 * leaves out falls back to the stock tokens.
 */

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
