import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { roundCorners } from "../theme/radius.ts";

/**
 * A mixing desk's fader: a cap riding a slot, upright (its name over it, its
 * value under) or lying down (its name and value over it). Its length is
 * what it is given: it fills its box along its travel.
 */
export const fader = style({
  display: "grid",
  gap: vars.space["1"],
  minWidth: 0,
  minHeight: 0,
  fontSize: vars.font.size.control,
  selectors: {
    '&[data-orientation="vertical"]': {
      gridTemplateRows: "auto minmax(0, 1fr) auto",
      justifyItems: "center",
      height: "100%",
    },
    '&[data-orientation="horizontal"]': {
      gridTemplateColumns: "minmax(0, 1fr) auto",
      alignItems: "center",
      width: "100%",
    },
  },
});

export const faderLabel = style({
  maxWidth: "100%",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const faderOutput = style({
  color: vars.color.fgMuted,
  fontVariantNumeric: "tabular-nums",
  selectors: {
    [`${fader}[data-orientation="vertical"] &`]: { gridRow: "3" },
  },
});

/** How far across its travel a cap reaches: the track is that wide, so the ticks show beside the slot. */
const across = "1.75rem";
/** A tick every tenth of the travel, a longer one at each half. */
const ticks = (to: "bottom" | "right") =>
  `repeating-linear-gradient(to ${to}, ${vars.color.fgMuted} 0 1px, transparent 1px 10%)`;

export const faderTrack = style({
  position: "relative",
  selectors: {
    '&[data-orientation="vertical"]': {
      gridRow: "2",
      width: across,
      // As tall as its row, less the clearance below: never past it, the value stays in sight under it.
      alignSelf: "stretch",
      minHeight: "2.5rem",
      // Half a cap's height clear at each end: the cap's middle is the value.
      marginBlock: 8,
    },
    '&[data-orientation="horizontal"]': {
      gridColumn: "1 / -1",
      height: across,
      width: "auto",
      marginInline: 8,
    },
    // The slot the cap rides in.
    "&::before": {
      content: "",
      position: "absolute",
      background: vars.color.surface["4"],
      ...roundCorners(vars.radius.full),
      boxShadow: `inset 0 1px 2px ${vars.color.borderStrong}`,
    },
    '&[data-orientation="vertical"]::before': {
      insetBlock: -8,
      left: "50%",
      width: 6,
      transform: "translateX(-50%)",
    },
    '&[data-orientation="horizontal"]::before': {
      insetInline: -8,
      top: "50%",
      height: 6,
      transform: "translateY(-50%)",
    },
    // The scale beside the slot.
    "&::after": { content: "", position: "absolute", opacity: 0.45, pointerEvents: "none" },
    '&[data-orientation="vertical"]::after': {
      insetBlock: 0,
      left: 0,
      width: 4,
      backgroundImage: ticks("bottom"),
      // The last tick, at the travel's end.
      borderBottom: `1px solid ${vars.color.fgMuted}`,
    },
    '&[data-orientation="horizontal"]::after': {
      insetInline: 0,
      bottom: 0,
      height: 4,
      backgroundImage: ticks("right"),
      borderRight: `1px solid ${vars.color.fgMuted}`,
    },
  },
});

/** From the travel's start to the cap: how much is let through, lit in the slot. */
export const faderFill = style({
  position: "absolute",
  background: vars.color.intent.accent.solid,
  ...roundCorners(vars.radius.full),
  opacity: 0.7,
  pointerEvents: "none",
  selectors: {
    [`${faderTrack}[data-orientation="vertical"] &`]: {
      left: "50%",
      bottom: -8,
      width: 2,
      transform: "translateX(-50%)",
    },
    [`${faderTrack}[data-orientation="horizontal"] &`]: {
      top: "50%",
      left: -8,
      height: 2,
      transform: "translateY(-50%)",
    },
  },
});

/** The cap: a block to hold, a line across it where the value is read. */
export const faderCap = style({
  background: `linear-gradient(${vars.color.overlay}, ${vars.color.surface["2"]})`,
  border: `${vars.border.thin} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.sm,
  boxShadow: vars.shadow.low,
  cursor: "grab",
  // Over the scale and the slot: they pass under it.
  zIndex: 1,
  selectors: {
    [`${faderTrack}[data-orientation="vertical"] &`]: { left: "50%", width: across, height: 16 },
    [`${faderTrack}[data-orientation="horizontal"] &`]: { top: "50%", width: 16, height: across },
    "&::after": {
      content: "",
      position: "absolute",
      background: vars.color.intent.accent.solid,
      ...roundCorners(vars.radius.full),
    },
    [`${faderTrack}[data-orientation="vertical"] &::after`]: {
      insetInline: 3,
      top: "50%",
      height: 2,
      transform: "translateY(-50%)",
    },
    [`${faderTrack}[data-orientation="horizontal"] &::after`]: {
      insetBlock: 3,
      left: "50%",
      width: 2,
      transform: "translateX(-50%)",
    },
    "&[data-dragging]": { cursor: "grabbing", borderColor: vars.color.intent.accent.solid },
    "&[data-focus-visible]": focusRing,
    "&[data-disabled]": { opacity: 0.5, cursor: "default" },
  },
});
