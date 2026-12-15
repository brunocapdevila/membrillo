import { globalStyle, style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";
import { forcedFocus } from "./focus.ts";
import { disabled } from "./states.ts";

/**
 * A field: a label and its control, stacked or side by side. Side by side,
 * fields line up as an inspector's property rows.
 */
export const field = recipe({
  base: {
    display: "grid",
    // Content keeps its height when the field is stretched by its parent.
    alignContent: "start",
    gap: vars.space["1"],
    minWidth: 0,
    fontSize: vars.font.size.control,
    selectors: { [disabled]: { opacity: vars.opacity.disabled } },
  },
  variants: {
    layout: {
      stack: {},
      inline: {
        gridTemplateColumns: "minmax(5rem, 38%) minmax(0, 1fr)",
        alignItems: "center",
        columnGap: vars.space["2"],
        // In a narrow container (an inspector in a slim panel) the label goes above its control:
        // beside it, it took the room the control's digits need.
        "@container": { "(max-width: 16rem)": { gridTemplateColumns: "minmax(0, 1fr)" } },
      },
      // Toolbars need the label's natural width, without inspector-column alignment.
      compact: {
        gridTemplateColumns: "max-content minmax(0, 1fr)",
        alignItems: "center",
        columnGap: vars.space["1"],
      },
    },
  },
  defaultVariants: { layout: "stack" },
});

export type FieldVariants = RecipeVariants<typeof field>;

export const label = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.control,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  userSelect: "none",
});

/** A label that scrubs its number field when dragged sideways. */
export const scrubLabel = style([label, { cursor: "ew-resize", touchAction: "none" }]);

/** Help and error text sit under the control, spanning the whole field. */
export const description = style({
  gridColumn: "1 / -1",
  color: vars.color.fgSubtle,
  fontSize: vars.font.size.xs,
});

export const errorText = style([description, { color: vars.color.intent.danger.text }]);

const focusedBorder = {
  borderColor: vars.color.focusRing,
  boxShadow: `0 0 0 1px ${vars.color.focusRing}`,
};

/** The box of a text-like control: sunk into the page in both modes. */
export const input = style([
  forcedFocus("&[data-focused], &:focus-visible"),
  {
    boxSizing: "border-box",
    width: "100%",
    minWidth: 0,
    minHeight: vars.size.control.sm,
    margin: 0,
    paddingBlock: 0,
    paddingInline: vars.space["2"],
    font: "inherit",
    fontSize: vars.font.size.control,
    color: vars.color.fg,
    // A quiet fill and no line at rest: the line is kept for focus and for an invalid value.
    background: vars.color.state.hover,
    border: `${vars.border.thin} solid transparent`,
    borderRadius: vars.radius.md,
    outline: "none",
    selectors: {
      "&::placeholder": { color: vars.color.fgSubtle },
      "&[data-hovered]": { background: vars.color.state.pressed },
      "&[data-focused], &:focus-visible": focusedBorder,
      "&[data-invalid]": { borderColor: vars.color.intent.danger.solid },
      [disabled]: { opacity: vars.opacity.disabled },
    },
  },
]);

/** An input with buttons inside its box: a number with steppers, a combobox. */
export const inputGroup = style([
  input,
  {
    display: "flex",
    alignItems: "stretch",
    paddingInline: 0,
    overflow: "hidden",
    selectors: { "&[data-focus-within]": focusedBorder },
  },
  forcedFocus("&[data-focus-within]"),
]);

/** The input inside a group: the group draws the box. */
export const groupedInput = style({
  flex: "1 1 auto",
  minWidth: 0,
  paddingInline: vars.space["2"],
  font: "inherit",
  color: "inherit",
  background: "transparent",
  border: "none",
  outline: "none",
  // A search field has its own clear button: not the browser's as well.
  selectors: { "&::-webkit-search-cancel-button": { appearance: "none", display: "none" } },
});

export const groupButton = style({
  display: "grid",
  placeItems: "center",
  width: vars.size.control.sm,
  // Its width kept in a narrow box: the input gives way, never the buttons.
  flexShrink: 0,
  padding: 0,
  font: "inherit",
  color: vars.color.fgMuted,
  background: "transparent",
  border: "none",
  outline: "none",
  selectors: {
    "&[data-hovered]": { background: vars.color.state.hover, color: vars.color.fg },
    "&[data-pressed]": { background: vars.color.state.pressed },
    [disabled]: { opacity: vars.opacity.disabled },
  },
});

/** A select's trigger: an input-like box with its value and a chevron. */
export const selectTrigger = style([
  input,
  {
    display: "flex",
    alignItems: "center",
    gap: vars.space["2"],
    textAlign: "start",
    cursor: "default",
    selectors: { "&[data-focus-visible]": focusedBorder, "&[data-pressed]": focusedBorder },
  },
]);

export const selectValue = style({
  flex: "1 1 auto",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  selectors: { "&[data-placeholder]": { color: vars.color.fgSubtle } },
});

/**
 * What opens a list or a calendar: @membrillo/ui's ChevronIcon (a fold's), turned to point down. In
 * a button of its own it takes the button's colour, brighter on hover; in a select's box, muted.
 */
export const chevron = style({
  display: "inline-grid",
  placeItems: "center",
  color: "inherit",
  transform: "rotate(90deg)",
  selectors: { [`${selectTrigger} &`]: { color: vars.color.fgMuted } },
});

/** A multi-line text box: the input's look, with room to grow and resize. */
export const textArea = style([
  input,
  {
    minHeight: `calc(${vars.size.control.sm} * 3)`,
    paddingBlock: vars.space["1"],
    lineHeight: vars.font.lineHeight.normal,
    resize: "vertical",
  },
]);

/** A search field: the input group, with a clear button once there is text. */
export const searchClear = style([
  groupButton,
  {
    borderLeft: "none",
    selectors: { "[data-empty] &": { visibility: "hidden" } },
  },
]);

export const searchIcon = style({
  display: "grid",
  placeItems: "center",
  paddingInlineStart: vars.space["2"],
  color: vars.color.fgSubtle,
});

/** A token field: text with inline tokens, in an input's box that grows with its lines. */
export const tokenInput = style([
  input,
  {
    minHeight: vars.size.control.sm,
    paddingBlock: 2,
    lineHeight: `calc(${vars.size.control.sm} - 6px)`,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    cursor: "text",
    selectors: {
      "&[data-focused]": {
        borderColor: vars.color.focusRing,
        boxShadow: `0 0 0 1px ${vars.color.focusRing}`,
      },
    },
  },
]);

export const token = style({
  paddingInline: vars.space["1"],
  color: vars.color.intent.accent.text,
  background: vars.color.intent.accent.surface,
  border: `${vars.border.thin} solid ${vars.color.intent.accent.border}`,
  borderRadius: vars.radius.sm,
  selectors: {
    "&[data-selected]": {
      color: vars.color.intent.accent.onSolid,
      background: vars.color.intent.accent.solid,
    },
  },
});

/** A drop zone: a dashed box that lights up while something is dragged over it. */
export const dropZone = style({
  display: "grid",
  placeItems: "center",
  gap: vars.space["2"],
  padding: vars.space["6"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.control,
  textAlign: "center",
  border: `${vars.border.thick} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  outline: "none",
  selectors: {
    "&[data-hovered]": { borderColor: vars.color.fgMuted },
    "&[data-focus-visible]": {
      borderColor: vars.color.focusRing,
      borderStyle: "solid",
    },
    "&[data-drop-target]": {
      color: vars.color.intent.accent.text,
      background: vars.color.selection,
      borderColor: vars.color.focusRing,
      borderStyle: "solid",
    },
  },
});

/** A form: its fields in a column. */
export const form = style({ display: "grid", gap: vars.space["3"], alignContent: "start" });

/** A vector field: its label, then a number field an axis, side by side. */
export const vectorAxes = style({
  display: "grid",
  // Never narrower than an axis's letter and three digits: where they don't fit in a row, the
  // last axes wrap below instead of cutting the numbers.
  gridTemplateColumns: "repeat(auto-fit, minmax(3.75em, 1fr))",
  gap: vars.space["1"],
  minWidth: 0,
});

/** One axis: its letter scrubs, in the axis's colour, beside the box. */
export const axisField = style({
  gridTemplateColumns: "auto minmax(0, 1fr)",
  alignItems: "center",
  columnGap: vars.space["1"],
});

// A dense box: the digits get the room a roomier field gives its padding.
globalStyle(`${axisField} input`, { paddingInline: vars.space["1"] });

// The axis letter: wide enough to grab, in its axis's colour.
globalStyle(`${axisField} > label`, {
  minWidth: "0.8em",
  fontWeight: vars.font.weight.semibold,
  textAlign: "center",
});
const axisColours = [
  vars.color.intent.danger.text,
  vars.color.intent.success.text,
  vars.color.intent.info.text,
];
axisColours.forEach((color, axis) =>
  globalStyle(`${axisField}[data-axis="${axis}"] > label`, { color }),
);
