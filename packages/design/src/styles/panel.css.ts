import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";

/** Panel padding by name: exported so nested radii can be built on it. */
export const panelPadding = {
  none: "0px",
  sm: vars.space["2"],
  md: vars.space["3"],
  lg: vars.space["4"],
};

/**
 * A panel: one level of surface. Its depth picks the step of the tonal ramp;
 * nest panels one depth deeper each (@membrillo/ui's Panel does it for you).
 */
export const panel = recipe({
  base: { minWidth: 0, minHeight: 0 },
  variants: {
    variant: {
      bordered: { border: `${vars.border.thin} solid ${vars.color.border}` },
      borderless: {},
      elevated: { boxShadow: vars.shadow.low },
      inset: { boxShadow: vars.shadow.inset },
    },
    depth: {
      0: { background: vars.color.surface["0"] },
      1: { background: vars.color.surface["1"] },
      2: { background: vars.color.surface["2"] },
      3: { background: vars.color.surface["3"] },
      4: { background: vars.color.surface["4"] },
      5: { background: vars.color.surface["5"] },
    },
    padding: {
      none: { padding: panelPadding.none },
      sm: { padding: panelPadding.sm },
      md: { padding: panelPadding.md },
      lg: { padding: panelPadding.lg },
    },
    radius: {
      none: { borderRadius: vars.radius.none },
      sm: { borderRadius: vars.radius.sm },
      md: { borderRadius: vars.radius.md },
      lg: { borderRadius: vars.radius.lg },
      xl: { borderRadius: vars.radius.xl },
    },
  },
  defaultVariants: { variant: "bordered", depth: 1, padding: "md" },
});

export type PanelVariants = RecipeVariants<typeof panel>;
