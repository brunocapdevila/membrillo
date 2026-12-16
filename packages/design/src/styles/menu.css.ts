import { style } from "@vanilla-extract/css";
import { nestedRadius } from "../theme/radius.ts";
import { vars } from "../theme/contract.css.ts";
import { popoverPadding } from "./popover.css.ts";
import { disabled, focused, open } from "./states.ts";

export const menu = style({
  display: "grid",
  // Rows as tall as their items: a menu with a max height (the command palette) scrolls
  // rather than squeezing items with a description into one line's height.
  gridAutoRows: "max-content",
  minWidth: "11rem",
  outline: "none",
  fontSize: vars.font.size.control,
});

/** Items curve with the popover around them: its radius less its padding and border. */
export const menuItem = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["2"],
  minHeight: vars.size.control.sm,
  paddingInline: vars.space["2"],
  borderRadius: nestedRadius(vars.radius.lg, popoverPadding, vars.border.thin),
  outline: "none",
  cursor: "default",
  userSelect: "none",
  selectors: {
    [open]: { background: vars.color.surface["3"] },
    [focused]: {
      background: vars.color.intent.accent.solid,
      color: vars.color.intent.accent.onSolid,
    },
    [disabled]: { opacity: vars.opacity.disabled },
  },
});

export const menuLabel = style({ flex: "1 1 auto" });

/** A label with a description under it. */
export const menuLabelStacked = style({
  display: "grid",
  gap: "1px",
  flex: "1 1 auto",
  paddingBlock: vars.space["1"],
});

/**
 * An item's second line: smaller and muted, wrapping rather than widening the
 * menu. Muted by a colour token, not opacity: on a focused item it takes the
 * accent fill's text colour at full strength (both pairs are in the contrast tests).
 */
export const menuDescription = style({
  maxWidth: "26rem",
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  whiteSpace: "normal",
  selectors: {
    [`${menuItem}[data-focused] &`]: { color: vars.color.intent.accent.onSolid },
  },
});

/** A keyboard shortcut or submenu chevron, pushed to the end of the item. */
export const menuTrailing = style({
  marginLeft: "auto",
  paddingLeft: vars.space["4"],
  opacity: vars.opacity.muted,
  fontSize: vars.font.size.xs,
  // A `kbd` is monospace by default: the menu's own face, its keys in the cells below.
  fontFamily: "inherit",
  display: "inline-flex",
  alignItems: "center",
});

/**
 * One key of a shortcut, in a cell a glyph wide: the keys of every item's shortcut stand in the
 * same columns from the menu's end, whatever each one's own width (⌘, S, a comma).
 */
export const menuKey = style({
  display: "inline-block",
  minWidth: "1em",
  textAlign: "center",
  lineHeight: 1,
});

/** The check or radio dot column of a selectable item. */
export const menuCheck = style({ width: "1em", textAlign: "center" });

export const menuSeparator = style({
  height: vars.border.thin,
  marginBlock: vars.space["1"],
  marginInline: vars.space["1"],
  background: vars.color.border,
});

export const menuHeader = style({
  paddingInline: vars.space["2"],
  paddingBlock: vars.space["1"],
  color: vars.color.fgSubtle,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  letterSpacing: vars.font.letterSpacing.wide,
  textTransform: "uppercase",
});
