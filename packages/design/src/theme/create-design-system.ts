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

/**
 * On a touch screen a control is at least 24 pixels each way (WCAG 2.5.8), whatever the density:
 * the control sizes say so, and every control sized by them follows.
 */
function touchTargets(selector: string, controls: Record<"xs" | "sm" | "md" | "lg", string>) {
  globalStyle(selector, {
    "@media": {
      "(pointer: coarse)": {
        vars: assignVars(vars.size.control, {
          xs: `max(24px, ${controls.xs})`,
          sm: `max(24px, ${controls.sm})`,
          md: `max(24px, ${controls.md})`,
          lg: `max(24px, ${controls.lg})`,
        }),
      },
    },
  });
}

/**
 * What the browser draws itself takes the system's colours: native checkboxes, radios and ranges
 * its accent, scrollbars its quiet border on the surface they cross. Both inherit, so set once.
 */
function nativeColours(selector: string) {
  globalStyle(selector, {
    accentColor: vars.color.intent.accent.solid,
    scrollbarColor: `${vars.color.borderStrong} transparent`,
  });
}

/** A design system as a class: apply it to any element to theme what is inside. */
export function createDesignSystem(input: DesignSystemInput = {}, debugId?: string): string {
  const tokens = resolveTokens(input, themeRefs);
  const className = createTheme(vars, tokens, debugId);
  reduceMotion(`.${className}`);
  touchTargets(`.${className}`, tokens.size.control);
  nativeColours(`.${className}`);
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
  const tokens = resolveTokens(input, themeRefs);
  createGlobalTheme(selector, vars, tokens);
  globalStyle(selector, { colorScheme: "light dark" });
  reduceMotion(selector);
  touchTargets(selector, tokens.size.control);
  nativeColours(selector);
}
