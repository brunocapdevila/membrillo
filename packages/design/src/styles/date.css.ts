import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { input } from "./field.css.ts";
import { focusRing, forcedFocus } from "./focus.ts";
import { disabled } from "./states.ts";

/** Date and time fields: an input-like box of editable segments. */
export const dateInput = style([
  input,
  {
    display: "flex",
    alignItems: "center",
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
    cursor: "text",
    selectors: {
      "&[data-focus-within]": {
        borderColor: vars.color.focusRing,
        boxShadow: `0 0 0 1px ${vars.color.focusRing}`,
      },
    },
  },
  forcedFocus("&[data-focus-within]"),
]);

/** A date picker's box: segments, then a button that opens the calendar. */
export const dateGroup = style([
  dateInput,
  { paddingInlineEnd: 0, overflow: "hidden", cursor: "default" },
]);

export const dateSegments = style({ display: "flex", flex: "0 0 auto" });

/** Pushes a date picker's calendar button to the end of its box. */
export const dateSpacer = style({ flex: "1 1 auto" });

export const dateSegment = style({
  paddingInline: 1,
  borderRadius: vars.radius.sm,
  outline: "none",
  caretColor: "transparent",
  selectors: {
    "&[data-placeholder]": { color: vars.color.fgSubtle },
    "&[data-type=literal]": { color: vars.color.fgSubtle, paddingInline: 0 },
    "&[data-focused]": {
      color: vars.color.intent.accent.onSolid,
      background: vars.color.intent.accent.solid,
    },
    "&[data-invalid]": { color: vars.color.intent.danger.text },
  },
});

export const calendar = style({
  display: "grid",
  gap: vars.space["2"],
  width: "fit-content",
  fontSize: vars.font.size.control,
});

export const calendarHeader = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
});

export const calendarHeading = style({
  flex: "1 1 auto",
  margin: 0,
  textAlign: "center",
  fontSize: vars.font.size.control,
  fontWeight: vars.font.weight.semibold,
});

export const calendarGrid = style({ borderCollapse: "collapse", borderSpacing: 0 });

export const calendarHeaderCell = style({
  paddingBlockEnd: vars.space["1"],
  color: vars.color.fgSubtle,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.medium,
});

/** Marks a range calendar, whose selected days join into a band. */
export const rangeCalendar = style({});

const solid = {
  color: vars.color.intent.accent.onSolid,
  background: vars.color.intent.accent.solid,
};

/** A day: solid and round when picked alone; in a range, a band with solid ends. */
export const calendarCell = style({
  display: "grid",
  placeItems: "center",
  width: vars.size.control.md,
  height: vars.size.control.md,
  fontVariantNumeric: "tabular-nums",
  borderRadius: vars.radius.md,
  outline: "none",
  cursor: "default",
  selectors: {
    "&[data-outside-month]": { visibility: "hidden" },
    "&[data-hovered]": { background: vars.color.surface["3"] },
    "&[data-pressed]": { background: vars.color.surface["4"] },
    "&[data-today]": { fontWeight: vars.font.weight.bold, color: vars.color.intent.accent.text },
    "&[data-selected]": solid,
    [`${rangeCalendar} &[data-selected]`]: {
      color: vars.color.intent.accent.text,
      background: vars.color.intent.accent.surface,
      borderRadius: 0,
    },
    [`${rangeCalendar} &[data-selection-start], ${rangeCalendar} &[data-selection-end]`]: solid,
    [`${rangeCalendar} &[data-selection-start]`]: {
      borderStartStartRadius: vars.radius.md,
      borderEndStartRadius: vars.radius.md,
    },
    [`${rangeCalendar} &[data-selection-end]`]: {
      borderStartEndRadius: vars.radius.md,
      borderEndEndRadius: vars.radius.md,
    },
    "&[data-unavailable]": { color: vars.color.fgSubtle, textDecoration: "line-through" },
    "&[data-focus-visible]": focusRing,
    [disabled]: { opacity: vars.opacity.disabled },
  },
});
