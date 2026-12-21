import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { roundCorners } from "../theme/radius.ts";

export const slider = style({
  display: "grid",
  gridTemplateColumns: "1fr auto",
  alignItems: "center",
  gap: vars.space["1"],
  fontSize: vars.font.size.control,
  selectors: {
    // A fader: its name, its track as tall as it is given, its value under it.
    '&[data-orientation="vertical"]': {
      gridTemplateColumns: "minmax(0, 1fr)",
      gridTemplateRows: "auto minmax(0, 1fr) auto",
      justifyItems: "center",
      height: "100%",
      minHeight: 0,
    },
  },
});

/** Label, track and value on one row: an inspector's property row. */
export const sliderInline = style({
  gridTemplateColumns: "minmax(5rem, 30%) minmax(0, 1fr) minmax(3.5rem, auto)",
  columnGap: vars.space["2"],
  selectors: {
    // No label (named by aria-label): the track and the value.
    "&[data-unlabelled]": { gridTemplateColumns: "minmax(0, 1fr) minmax(3.5rem, auto)" },
    // Nor a value: the track alone.
    "&[data-unlabelled][data-bare]": { gridTemplateColumns: "minmax(0, 1fr)" },
  },
});

export const sliderOutput = style({
  color: vars.color.fgMuted,
  fontVariantNumeric: "tabular-nums",
  selectors: {
    [`${sliderInline} &`]: { gridColumn: "3", gridRow: "1", textAlign: "end" },
    [`${sliderInline}[data-unlabelled] &`]: { gridColumn: "2" },
    [`${slider}[data-orientation="vertical"] &`]: { gridColumn: "1", gridRow: "3" },
  },
});

export const sliderTrack = style({
  position: "relative",
  gridColumn: "1 / -1",
  height: vars.size.control.sm,
  selectors: {
    // Inline, the track sits between the label and the value.
    [`${sliderInline} &`]: { gridColumn: "2", gridRow: "1" },
    [`${sliderInline}[data-unlabelled] &`]: { gridColumn: "1" },
    '&[data-orientation="vertical"]': {
      gridColumn: "1",
      gridRow: "2",
      width: vars.size.control.sm,
      height: "100%",
      minHeight: "3rem",
    },
    '&[data-orientation="vertical"]::before': {
      insetInline: "auto",
      insetBlock: 0,
      left: "50%",
      top: 0,
      width: 4,
      height: "auto",
      transform: "translateX(-50%)",
    },
    // Small: a thinner line, in a row no taller than a small control.
    [`${slider}[data-size="sm"] &`]: { height: vars.size.control.xs },
    [`${slider}[data-size="sm"] &::before`]: { height: 2 },
    "&::before": {
      content: "",
      position: "absolute",
      insetInline: 0,
      top: "50%",
      height: 4,
      transform: "translateY(-50%)",
      background: vars.color.surface["4"],
      ...roundCorners(vars.radius.full),
    },
  },
});

/** The filled part of the track, sized by the component from the value. */
export const sliderFill = style({
  position: "absolute",
  left: 0,
  top: "50%",
  height: 4,
  transform: "translateY(-50%)",
  background: vars.color.intent.accent.solid,
  ...roundCorners(vars.radius.full),
  selectors: {
    [`${slider}[data-size="sm"] &`]: { height: 2 },
    // Filled from the bottom up; its place and height are the component's.
    [`${sliderTrack}[data-orientation="vertical"] &`]: {
      left: "50%",
      top: "auto",
      width: 4,
      height: "auto",
      transform: "translateX(-50%)",
    },
  },
});

export const sliderThumb = style({
  top: "50%",
  width: 14,
  height: 14,
  background: vars.color.overlay,
  border: `${vars.border.thick} solid ${vars.color.intent.accent.solid}`,
  ...roundCorners(vars.radius.full),
  boxShadow: vars.shadow.low,
  selectors: {
    "&[data-dragging]": { background: vars.color.intent.accent.solid },
    // Small: a dot on the line, for a dense row (an inspector's) with its number beside it.
    [`${slider}[data-size="sm"] &`]: {
      width: 10,
      height: 10,
      borderWidth: vars.border.thin,
      boxShadow: "none",
    },
    "&[data-focus-visible]": focusRing,
    // Its height along the track is the component's; across it, the middle.
    [`${sliderTrack}[data-orientation="vertical"] &`]: { left: "50%" },
  },
});
