import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { disabled, focusVisible, forcedSelected, hovered, selected } from "./states.ts";

export const tree = style({
  display: "grid",
  alignContent: "start",
  outline: "none",
  fontSize: vars.font.size.control,
  overflow: "auto",
});

/** One row; React Aria sets `--tree-item-level`, so rows indent by depth. */
export const treeItem = style([
  forcedSelected("&[data-selected], &[aria-pressed=true]"),
  {
    display: "flex",
    alignItems: "center",
    gap: vars.space["1"],
    minHeight: vars.size.control.sm,
    paddingInlineStart: `calc(${vars.space["1"]} + (var(--tree-item-level, 1) - 1) * ${vars.space["4"]})`,
    paddingInlineEnd: vars.space["2"],
    borderRadius: vars.radius.sm,
    outline: "none",
    cursor: "default",
    userSelect: "none",
    selectors: {
      [hovered]: { background: vars.color.surface["3"] },
      [selected]: {
        background: vars.color.intent.accent.surface,
        color: vars.color.intent.accent.text,
      },
      // A navigation tree's current page, and the sections above it.
      "&[data-current]": {
        background: vars.color.intent.accent.surface,
        color: vars.color.intent.accent.text,
        fontWeight: vars.font.weight.semibold,
      },
      "&[data-current-ancestor]": { fontWeight: vars.font.weight.semibold },
      "&[data-selected][data-focused]": {
        background: vars.color.intent.accent.solid,
        color: vars.color.intent.accent.onSolid,
      },
      [focusVisible]: {
        outline: `${vars.border.thin} solid ${vars.color.focusRing}`,
        outlineOffset: "-1px",
      },
      [disabled]: { opacity: vars.opacity.disabled },
    },
  },
]);

/** The expand chevron: turns when the row is expanded; keeps its space on leaves. */
export const treeChevron = style({
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: "1rem",
  height: "1rem",
  padding: 0,
  color: "inherit",
  background: "transparent",
  border: "none",
  opacity: vars.opacity.muted,
  transition: `transform ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
  selectors: { [`${treeItem}[data-expanded] &`]: { transform: "rotate(90deg)" } },
});

/** What a row says at its end (a count, a time): pushed right, muted, its digits aligned. */
export const treeTrailing = style({
  marginInlineStart: "auto",
  paddingInlineStart: vars.space["2"],
  // Clear of a scrollbar laid over the tree's edge (macOS draws them over content, taking no room).
  paddingInlineEnd: vars.space["3"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
  selectors: { [`${treeItem}[data-selected] &`]: { color: "inherit" } },
});
