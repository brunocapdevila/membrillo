import { style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { vars } from "../theme/contract.css.ts";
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
export const input = style({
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
  background: vars.color.surface["0"],
  border: `${vars.border.thin} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  outline: "none",
  selectors: {
    "&::placeholder": { color: vars.color.fgSubtle },
    "&[data-hovered]": { borderColor: vars.color.borderStrong },
    "&[data-focused], &:focus-visible": focusedBorder,
    "&[data-invalid]": { borderColor: vars.color.intent.danger.solid },
    [disabled]: { opacity: vars.opacity.disabled },
  },
});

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
});

export const groupButton = style({
  display: "grid",
  placeItems: "center",
  width: vars.size.control.sm,
  padding: 0,
  font: "inherit",
  color: vars.color.fgMuted,
  background: "transparent",
  border: "none",
  borderLeft: `${vars.border.thin} solid ${vars.color.border}`,
  outline: "none",
  selectors: {
    "&[data-hovered]": { background: vars.color.surface["3"], color: vars.color.fg },
    "&[data-pressed]": { background: vars.color.surface["4"] },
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

export const chevron = style({ color: vars.color.fgMuted, fontSize: vars.font.size.xs });
