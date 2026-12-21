import { keyframes, style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";
import { roundCorners } from "../theme/radius.ts";

/** Progress bars and meters: a label and value over a track the component fills. */
export const progress = style({
  display: "grid",
  gridTemplateColumns: "1fr auto",
  alignItems: "center",
  gap: vars.space["1"],
  minWidth: "8rem",
  fontSize: vars.font.size.control,
});

export const progressValue = style({
  color: vars.color.fgMuted,
  fontVariantNumeric: "tabular-nums",
});

export const progressTrack = style({
  position: "relative",
  gridColumn: "1 / -1",
  height: 6,
  overflow: "hidden",
  background: vars.color.surface["4"],
  ...roundCorners(vars.radius.full),
});

const sweep = keyframes({
  from: { transform: "translateX(-100%)" },
  to: { transform: "translateX(250%)" },
});

/** The filled part, sized by the component; its colour says how full a meter is. */
export const progressFill = recipe({
  base: {
    height: "100%",
    ...roundCorners(vars.radius.full),
    transition: `width ${vars.motion.duration.normal} ${vars.motion.easing.standard}`,
  },
  variants: {
    tone: {
      accent: { background: vars.color.intent.accent.solid },
      success: { background: vars.color.intent.success.solid },
      warning: { background: vars.color.intent.warning.solid },
      danger: { background: vars.color.intent.danger.solid },
    },
    indeterminate: {
      true: { width: "40%", animation: `${sweep} 1.2s ${vars.motion.easing.standard} infinite` },
      false: {},
    },
  },
  defaultVariants: { tone: "accent", indeterminate: false },
});

export type ProgressFillVariants = RecipeVariants<typeof progressFill>;

const spin = keyframes({ to: { transform: "rotate(360deg)" } });

/** A spinner: a ring with one bright quarter, for waits of unknown length. */
export const spinner = style({
  display: "inline-block",
  flexShrink: 0,
  boxSizing: "border-box",
  width: "1em",
  height: "1em",
  border: `2px solid ${vars.color.surface["4"]}`,
  borderTopColor: vars.color.intent.accent.solid,
  ...roundCorners(vars.radius.full),
  animation: `${spin} 0.8s linear infinite`,
  "@media": { "(prefers-reduced-motion: reduce)": { animationDuration: "2.4s" } },
});
