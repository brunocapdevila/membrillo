import { createVar, fallbackVar, globalStyle, style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";
import { roundCorners } from "../theme/radius.ts";

/** A knob: its dial, its value under it, its label under that. */
export const knob = style({
  display: "inline-grid",
  justifyItems: "center",
  gap: vars.space["0.5"],
  fontSize: vars.font.size.control,
  userSelect: "none",
  selectors: { "&[data-disabled]": { opacity: vars.opacity.disabled } },
});

/**
 * How big the dial is: three sizes, or `fit`, the size its host says in
 * `--knob-fit` on an ancestor (a knob in a cell of a grid, scaling with it;
 * `md` when nothing says).
 */
export const knobSizes = styleVariants({
  sm: { vars: { "--knob-size": "2.25rem" } },
  md: { vars: { "--knob-size": "3rem" } },
  lg: { vars: { "--knob-size": "4rem" } },
  fit: { vars: { "--knob-size": "var(--knob-fit, 3rem)" } },
});

export const knobDial = style({
  width: "var(--knob-size)",
  height: "var(--knob-size)",
  ...roundCorners(vars.radius.full),
  cursor: "ns-resize",
  touchAction: "none",
  outline: "none",
  selectors: {
    // Not after a press of the mouse (it focuses the dial by script, which browsers may ring).
    "&:focus-visible:not([data-pointer])": focusRing,
    "[data-disabled] > &": { cursor: "default" },
  },
});

/** The arc it turns through, unfilled. */
export const knobTrack = style({
  fill: "none",
  stroke: vars.color.surface["4"],
  strokeWidth: 8,
  strokeLinecap: "round",
});

/** The arc from its min (or middle) to its value, in the accent. */
export const knobFill = style({
  fill: "none",
  stroke: vars.color.intent.accent.solid,
  strokeWidth: 8,
  strokeLinecap: "round",
});

/** The knob itself, raised off the panel. */
export const knobCap = style({
  fill: vars.color.surface["5"],
  stroke: vars.color.borderStrong,
  strokeWidth: 1.5,
});

/** The line on the cap that says where it points. */
export const knobPointer = style({
  stroke: vars.color.fg,
  strokeWidth: 5,
  strokeLinecap: "round",
});

export const knobValue = style({
  color: vars.color.fg,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
});

export const knobLabel = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  textAlign: "center",
  maxWidth: "6rem",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/**
 * Compact: its label and its value in one line under it, the value shown in
 * the label's place while it is hovered, focused or turned.
 */
export const knobCompact = style({ gap: 0 });

globalStyle(`${knobCompact} > ${knobValue}, ${knobCompact} > ${knobLabel}`, {
  gridRow: "2",
  gridColumn: "1",
  transition: "opacity 80ms",
});
globalStyle(`${knobCompact} > ${knobValue}`, { opacity: 0, fontSize: vars.font.size.xs });
globalStyle(`${knobCompact}:is(:hover, :focus-within) > ${knobValue}`, { opacity: 1 });
globalStyle(`${knobCompact}:is(:hover, :focus-within) > ${knobLabel}`, { opacity: 0 });

/** How wide a `knobRow`'s columns are; none: the row's width shared out. */
export const knobColumn = createVar();

/**
 * Knobs in a row of equal columns, each centred in its own: a knob's text
 * grown as it is turned (`5.41 s` after `1 s`) moves no knob. Columns of a
 * fixed width (`knobColumn`) where the row is as wide as its knobs (a card
 * sized by its content): shared out, they would grow with the widest text.
 */
export const knobRow = style({
  display: "grid",
  gridAutoFlow: "column",
  gridAutoColumns: fallbackVar(knobColumn, "minmax(0, 1fr)"),
  minWidth: 0,
});
/** Each knob as wide as its column, whatever its text: its dial stays where it is. */
globalStyle(`${knobRow} > *`, { width: "100%", minWidth: 0 });
// A label or value longer than its column is cut short there, not drawn over its neighbour's.
globalStyle(`${knobRow} > * span`, {
  maxWidth: "100%",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

/** What moves it besides the hand (an LFO, an envelope): the span it reaches, inside its arc, in amber. */
export const knobModulation = style({
  fill: "none",
  stroke: vars.color.intent.warning.solid,
  strokeWidth: 5,
  strokeLinecap: "round",
  opacity: 0.85,
});

/** Where it is now with what moves it: a dot riding the arc. */
export const knobLive = style({
  fill: vars.color.intent.warning.solid,
  stroke: vars.color.surface["1"],
  strokeWidth: 2,
});
