import { globalStyle, style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";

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
  borderRadius: vars.radius.full,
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
