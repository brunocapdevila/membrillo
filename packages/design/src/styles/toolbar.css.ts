import { style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";

export const toolbar = recipe({
  base: { display: "flex", alignItems: "center", gap: vars.space["1"], minWidth: 0 },
  variants: { orientation: { horizontal: {}, vertical: { flexDirection: "column" } } },
  defaultVariants: { orientation: "horizontal" },
});

export const separator = recipe({
  base: { flexShrink: 0, background: vars.color.border, border: "none", margin: 0 },
  variants: {
    orientation: {
      horizontal: { height: vars.border.thin, alignSelf: "stretch" },
      vertical: { width: vars.border.thin, alignSelf: "stretch", marginInline: vars.space["1"] },
    },
  },
  defaultVariants: { orientation: "horizontal" },
});

/** A group of toggles joined into one control, as a segmented button. */
export const toggleGroup = style({
  display: "inline-flex",
  padding: vars.space["0.5"],
  gap: vars.space["0.5"],
  background: vars.color.surface["3"],
  borderRadius: vars.radius.md,
});

/** One with more toggles than its room may hold: on as many lines as they need, never past its edge. */
export const toggleGroupWrap = style({ flexWrap: "wrap", maxWidth: "100%" });

/** A disclosure: a heading button that folds a section, as an inspector's foldouts. */
export const disclosure = style({ display: "grid", minWidth: 0 });

/** Foldouts stacked as an accordion. */
export const disclosureGroup = style({ display: "grid", gap: vars.space["0.5"], minWidth: 0 });

export const disclosureTrigger = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  width: "100%",
  minHeight: vars.size.control.sm,
  padding: `0 ${vars.space["1"]}`,
  font: "inherit",
  fontSize: vars.font.size.control,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.fg,
  textAlign: "start",
  background: "transparent",
  border: "none",
  borderRadius: vars.radius.sm,
  outline: "none",
  selectors: {
    "&[data-hovered]": { background: vars.color.surface["3"] },
    "&[data-focus-visible]": focusRing,
  },
});

/** The fold mark's box: @membrillo/ui's ChevronIcon centred in it, turning in place as the section opens. */
export const disclosureChevron = style({
  display: "inline-grid",
  placeItems: "center",
  width: "1rem",
  opacity: vars.opacity.muted,
  transition: `transform ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
  selectors: { [`${disclosure}[data-expanded] &`]: { transform: "rotate(90deg)" } },
});

export const disclosurePanel = style({
  display: "grid",
  gap: vars.space["1"],
  paddingBlock: vars.space["1"],
  paddingInlineStart: vars.space["5"],
});

export const kbd = style({
  display: "inline-flex",
  alignItems: "center",
  paddingInline: vars.space["1"],
  minHeight: "1.4em",
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.xs,
  color: vars.color.fgMuted,
  background: vars.color.surface["2"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  borderBottomWidth: vars.border.thick,
  borderRadius: vars.radius.sm,
});
