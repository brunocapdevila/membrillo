import { assignInlineVars } from "@vanilla-extract/dynamic";
import { vars } from "./contract.css.ts";
import { themeRefs } from "./theme-refs.css.ts";
import { resolveTokens, type DesignSystemInput } from "./tokens.ts";

/**
 * A design system made at runtime, as inline CSS variables: put them in an
 * element's style to theme what is inside, as `createDesignSystem`'s class
 * does. For design-system editors, and themes the user picks.
 */
export function inlineDesignSystem(input: DesignSystemInput = {}): Record<string, string> {
  const tokens = resolveTokens(input, themeRefs);
  // Durations stay with the stylesheet, which stops them for reduced motion,
  // unless the input sets them.
  const motion = input.motion?.duration ? tokens.motion : { easing: tokens.motion.easing };
  return assignInlineVars(vars, { ...tokens, motion } as typeof tokens);
}
