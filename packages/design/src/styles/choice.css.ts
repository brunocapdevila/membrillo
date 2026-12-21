import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { disabled } from "./states.ts";
import { roundCorners } from "../theme/radius.ts";

/** A checkbox, radio or switch with its label: the indicator styles from the parent's state. */
export const choice = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space["2"],
  minHeight: vars.size.control.sm,
  fontSize: vars.font.size.control,
  color: vars.color.fg,
  cursor: "default",
  userSelect: "none",
  selectors: { [disabled]: { opacity: vars.opacity.disabled } },
});

const box = {
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  boxSizing: "border-box",
  width: "1rem",
  height: "1rem",
  color: "transparent",
  background: vars.color.surface["0"],
  border: `${vars.border.thin} solid ${vars.color.borderStrong}`,
  transitionProperty: "background-color, border-color, color",
  transitionDuration: vars.motion.duration.fast,
} as const;

const checked = {
  color: vars.color.intent.accent.onSolid,
  background: vars.color.intent.accent.solid,
  borderColor: vars.color.intent.accent.solid,
};

export const checkbox = style({
  ...box,
  borderRadius: vars.radius.sm,
  fontSize: "0.75rem",
  lineHeight: 1,
  selectors: {
    [`${choice}[data-hovered] &`]: { borderColor: vars.color.fgMuted },
    [`${choice}[data-selected] &, ${choice}[data-indeterminate] &`]: checked,
    [`${choice}[data-focus-visible] &`]: focusRing,
    [`${choice}[data-invalid] &`]: { borderColor: vars.color.intent.danger.solid },
  },
});

export const radio = style({
  ...box,
  ...roundCorners(vars.radius.full),
  selectors: {
    [`${choice}[data-hovered] &`]: { borderColor: vars.color.fgMuted },
    [`${choice}[data-selected] &`]: {
      borderColor: vars.color.intent.accent.solid,
      borderWidth: "0.3rem",
    },
    [`${choice}[data-focus-visible] &`]: focusRing,
  },
});

export const switchTrack = style({
  position: "relative",
  flexShrink: 0,
  boxSizing: "border-box",
  width: "1.75rem",
  height: "1rem",
  background: vars.color.surface["4"],
  border: `${vars.border.thin} solid ${vars.color.borderStrong}`,
  ...roundCorners(vars.radius.full),
  transitionProperty: "background-color, border-color",
  transitionDuration: vars.motion.duration.fast,
  selectors: {
    [`${choice}[data-selected] &`]: {
      background: vars.color.intent.accent.solid,
      borderColor: vars.color.intent.accent.solid,
    },
    [`${choice}[data-focus-visible] &`]: focusRing,
  },
});

export const switchThumb = style({
  position: "absolute",
  top: 1,
  left: 1,
  width: "calc(1rem - 4px)",
  height: "calc(1rem - 4px)",
  background: vars.color.overlay,
  ...roundCorners(vars.radius.full),
  boxShadow: vars.shadow.low,
  transition: `transform ${vars.motion.duration.normal} ${vars.motion.easing.standard}`,
  selectors: { [`${choice}[data-selected] &`]: { transform: "translateX(0.75rem)" } },
});

export const choiceGroup = style({ display: "grid", gap: vars.space["1"] });
