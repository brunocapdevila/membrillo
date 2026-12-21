import { style } from "@vanilla-extract/css";
import { nestedRadius } from "../theme/radius.ts";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { disabled, focusVisible, forcedSelected, hovered } from "./states.ts";
import { roundCorners } from "../theme/radius.ts";

/**
 * Collections on the page, not in a popover: list boxes, grid lists, tag
 * groups and tables. Rows show selection as the tree does: a quiet accent
 * surface, and the solid accent while focused.
 */

const listPadding = vars.space["1"];

const box = {
  boxSizing: "border-box",
  padding: listPadding,
  background: vars.color.surface["0"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  outline: "none",
  overflow: "auto",
  fontSize: vars.font.size.control,
} as const;

const rowSelectors = {
  [hovered]: { background: vars.color.surface["3"] },
  "&[data-selected]": {
    background: vars.color.intent.accent.surface,
    color: vars.color.intent.accent.text,
  },
  "&[data-selected][data-focused]": {
    background: vars.color.intent.accent.solid,
    color: vars.color.intent.accent.onSolid,
  },
  [focusVisible]: {
    outline: `${vars.border.thin} solid ${vars.color.focusRing}`,
    outlineOffset: "-1px",
  },
  [disabled]: { opacity: vars.opacity.disabled },
};

/** Rows curve with the box around them: its radius less its padding and border. */
const rowRadius = nestedRadius(vars.radius.md, listPadding, vars.border.thin);

export const listBox = style({
  ...box,
  display: "grid",
  alignContent: "start",
  selectors: { "&[data-focus-visible]": focusRing, "&[data-drop-target]": focusRing },
});

/** A list box item on the page: the menu row, with the tree's selection. */
export const listBoxItem = style([
  forcedSelected("&[data-selected]"),
  {
    display: "flex",
    alignItems: "center",
    gap: vars.space["2"],
    minHeight: vars.size.control.sm,
    paddingInline: vars.space["2"],
    borderRadius: rowRadius,
    outline: "none",
    cursor: "default",
    userSelect: "none",
    selectors: rowSelectors,
  },
]);

export const gridList = style([listBox, {}]);

/** A grid list row: a checkbox or drag handle, its content, and its actions. */
export const gridListItem = style([
  listBoxItem,
  { selectors: { "&[data-dragging]": { opacity: 0.5 } } },
]);

/** Where a dragged item would land between two rows. */
export const dropIndicator = style({
  selectors: {
    "&[data-drop-target]": {
      outline: `1px solid ${vars.color.focusRing}`,
    },
  },
});

export const tagGroup = style({ display: "grid", alignContent: "start", gap: vars.space["1"] });

export const tagList = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["1"],
});

/** A tag: a small pill, selectable when its group is, removable when it allows. */
export const tag = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space["1"],
  minHeight: vars.size.control.xs,
  paddingInline: vars.space["2"],
  fontSize: vars.font.size.xs,
  color: vars.color.fg,
  background: vars.color.surface["2"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  ...roundCorners(vars.radius.full),
  outline: "none",
  cursor: "default",
  userSelect: "none",
  selectors: {
    [hovered]: { borderColor: vars.color.borderStrong },
    "&[data-selected]": {
      color: vars.color.intent.accent.onSolid,
      background: vars.color.intent.accent.solid,
      borderColor: vars.color.intent.accent.solid,
    },
    "&[data-focus-visible]": focusRing,
    [disabled]: { opacity: vars.opacity.disabled },
  },
});

export const tagRemove = style({
  display: "grid",
  placeItems: "center",
  width: "1em",
  height: "1em",
  marginInlineEnd: `calc(-1 * ${vars.space["1"]})`,
  padding: 0,
  font: "inherit",
  lineHeight: 1,
  color: "inherit",
  background: "transparent",
  border: "none",
  ...roundCorners(vars.radius.full),
  opacity: vars.opacity.muted,
  outline: "none",
  selectors: {
    "&[data-hovered]": { opacity: 1, background: vars.color.surface["4"] },
    "&[data-focus-visible]": focusRing,
  },
});

// Tables: a header row that sticks, rows that select, columns that resize.

export const tableContainer = style({
  ...box,
  padding: 0,
  position: "relative",
});

export const table = style({
  width: "100%",
  borderCollapse: "separate",
  borderSpacing: 0,
  fontSize: vars.font.size.control,
  outline: "none",
  selectors: { "&[data-focus-visible]": { ...focusRing, outlineOffset: "-2px" } },
});

export const tableHeader = style({
  position: "sticky",
  top: 0,
  zIndex: 1,
  background: vars.color.surface["2"],
});

export const column = style({
  boxSizing: "border-box",
  height: vars.size.control.md,
  paddingInline: vars.space["2"],
  textAlign: "start",
  fontWeight: vars.font.weight.semibold,
  color: vars.color.fgMuted,
  whiteSpace: "nowrap",
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
  outline: "none",
  cursor: "default",
  userSelect: "none",
  selectors: {
    "&[data-allows-sorting]": { cursor: "pointer" },
    "&[data-hovered][data-allows-sorting]": { color: vars.color.fg },
    "&[data-focus-visible]": { ...focusRing, outlineOffset: "-2px" },
  },
});

/** A column heading's label, sort arrow and resizer, in a row. */
export const columnContent = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  height: "100%",
});

export const sortIndicator = style({ fontSize: vars.font.size.xs, opacity: vars.opacity.muted });

/** The resize handle at a column's end: a line that brightens on hover and drag. */
export const columnResizer = style({
  alignSelf: "stretch",
  boxSizing: "content-box",
  width: vars.border.thin,
  marginInlineStart: "auto",
  paddingInline: 3,
  backgroundClip: "content-box",
  background: vars.color.border,
  cursor: "col-resize",
  touchAction: "none",
  outline: "none",
  selectors: {
    "&[data-hovered], &[data-resizing], &[data-focus-visible]": {
      background: vars.color.focusRing,
      backgroundClip: "content-box",
    },
  },
});

export const row = style([
  forcedSelected("&[data-selected]"),
  {
    outline: "none",
    cursor: "default",
    selectors: {
      ...rowSelectors,
      "&[data-dragging]": { opacity: 0.5 },
    },
  },
]);

export const cell = style({
  boxSizing: "border-box",
  height: vars.size.control.md,
  paddingInline: vars.space["2"],
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  outline: "none",
  selectors: {
    [`${row}:last-child &`]: { borderBottom: "none" },
    "&[data-focus-visible]": { ...focusRing, outlineOffset: "-2px" },
  },
});

/** What a collection shows when it has no items. */
export const emptyState = style({
  padding: vars.space["4"],
  color: vars.color.fgSubtle,
  textAlign: "center",
});
