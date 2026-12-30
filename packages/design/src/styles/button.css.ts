import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { buttonFillVars } from "../theme/button-fill.ts";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { disabled, focusVisible, hovered, pressed, selected } from "./states.ts";

const { intent } = vars.color;

const own = buttonFillVars;

/** A solid fill of one intent, or the app's own (`buttonFill`), moving as it is hovered and pressed. */
const solid = (colors: typeof intent.accent) => {
  const fill = (name: string, theme: string) => {
    const color = `var(${name}, ${theme})`;
    return { background: color, borderColor: color };
  };
  return {
    ...fill(own.ground, colors.solid),
    color: `var(${own.ink}, ${colors.onSolid})`,
    selectors: {
      [hovered]: fill(own.hovered, colors.solidHover),
      [pressed]: fill(own.pressed, colors.solidActive),
    },
  };
};

export const button = recipe({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: vars.space["1.5"],
    boxSizing: "border-box",
    margin: 0,
    paddingBlock: 0,
    fontFamily: vars.font.family.ui,
    fontSize: vars.font.size.control,
    fontWeight: vars.font.weight.medium,
    lineHeight: 1,
    whiteSpace: "nowrap",
    // The recipe also styles links: never underlined, as a button is not.
    textDecoration: "none",
    userSelect: "none",
    border: `${vars.border.thin} solid transparent`,
    borderRadius: vars.radius.md,
    outline: "none",
    transitionProperty: "background-color, border-color, color, box-shadow",
    transitionDuration: vars.motion.duration.fast,
    transitionTimingFunction: vars.motion.easing.standard,
    selectors: {
      [focusVisible]: focusRing,
      [disabled]: { opacity: vars.opacity.disabled },
    },
  },
  variants: {
    intent: {
      primary: solid(intent.accent),
      danger: solid(intent.danger),
      secondary: {
        // A quiet fill and no line: a tint over whatever it is on.
        background: vars.color.state.hover,
        color: vars.color.fg,
        selectors: {
          [hovered]: { background: vars.color.state.pressed },
          [pressed]: { background: vars.color.state.held },
          [selected]: {
            background: intent.accent.surface,
            borderColor: intent.accent.border,
            color: intent.accent.text,
          },
        },
      },
      ghost: {
        background: "transparent",
        color: vars.color.fg,
        selectors: {
          [hovered]: { background: vars.color.state.hover },
          [pressed]: { background: vars.color.state.pressed },
          [selected]: { background: intent.accent.surface, color: intent.accent.text },
        },
      },
    },
    size: {
      xs: { minHeight: vars.size.control.xs, paddingInline: vars.space["1.5"] },
      sm: { minHeight: vars.size.control.sm, paddingInline: vars.space["2"] },
      md: { minHeight: vars.size.control.md, paddingInline: vars.space["3"] },
      lg: { minHeight: vars.size.control.lg, paddingInline: vars.space["4"] },
    },
    /** A square button around one icon. */
    iconOnly: { true: { paddingInline: 0 }, false: {} },
  },
  compoundVariants: (["xs", "sm", "md", "lg"] as const).map((size) => ({
    variants: { size, iconOnly: true },
    style: { minWidth: vars.size.control[size] },
  })),
  defaultVariants: { intent: "secondary", size: "md", iconOnly: false },
});

export type ButtonVariants = RecipeVariants<typeof button>;
