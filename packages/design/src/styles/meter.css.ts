import { style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

/**
 * A level meter in LED segments, as on a mixing desk: green, then amber as
 * it nears full scale, red at the top; the highest it reached held as a
 * tick, a clip light at its end, and under it (or beside it, upright) how
 * much a limiter or a duck takes away.
 *
 * It is drawn from four values on its element, each 0 to 1 over its travel,
 * given as props or written straight onto it each frame by whoever reads
 * the sound (no render a frame): `--meter-level`, `--meter-held`,
 * `--meter-reduction`, and `data-clipping`. `--meter-warn` and `--meter-hot`
 * say where amber and red begin.
 */

/** The red of a clip, as on hardware: fixed, not themed. */
const ledRed = "#ff2d1f";
const green = vars.color.intent.success.solid;
const amber = vars.color.intent.warning.solid;

/** The three zones along the travel, towards `to`. */
const zones = (to: "right" | "top") =>
  `linear-gradient(to ${to}, ${green} 0 calc(var(--meter-warn, 0.8) * 100%), ${amber} calc(var(--meter-warn, 0.8) * 100%) calc(var(--meter-hot, 0.95) * 100%), ${ledRed} calc(var(--meter-hot, 0.95) * 100%))`;
/** LED segments: three pixels lit, one dark. */
const segments = (to: "right" | "top") =>
  `repeating-linear-gradient(to ${to}, #000 0 3px, transparent 3px 4px)`;

export const meter = style({
  display: "grid",
  gap: 3,
  minWidth: 0,
  minHeight: 0,
  selectors: {
    '&[data-orientation="horizontal"]': {
      gridTemplateColumns: "minmax(0, 1fr) auto",
      alignItems: "center",
      width: "100%",
    },
    '&[data-orientation="vertical"]': {
      gridTemplateRows: "auto minmax(0, 1fr)",
      gridAutoFlow: "column",
      justifyItems: "center",
      height: "100%",
    },
  },
});

/** The level's bar: every segment there, dimmed, the lit ones over them. */
export const meterBar = style({
  position: "relative",
  selectors: {
    [`${meter}[data-orientation="horizontal"] &`]: {
      gridColumn: "1",
      height: 7,
      background: zones("right"),
      maskImage: segments("right"),
    },
    [`${meter}[data-orientation="vertical"] &`]: {
      gridRow: "2",
      width: 7,
      height: "100%",
      minHeight: "1.5rem",
      background: zones("top"),
      maskImage: segments("top"),
    },
    // The unlit segments: the same zones, dimmed.
    "&::before": {
      content: "",
      position: "absolute",
      inset: 0,
      background: vars.color.surface["0"],
      opacity: 0.82,
    },
  },
});

export const meterLit = style({
  position: "absolute",
  inset: 0,
  zIndex: 1,
  selectors: {
    [`${meter}[data-orientation="horizontal"] &`]: {
      background: zones("right"),
      clipPath: "inset(0 calc((1 - var(--meter-level, 0)) * 100%) 0 0)",
    },
    [`${meter}[data-orientation="vertical"] &`]: {
      background: zones("top"),
      clipPath: "inset(calc((1 - var(--meter-level, 0)) * 100%) 0 0 0)",
    },
  },
});

/** The highest it reached, held a moment: one segment, in the text's colour. None at the foot. */
export const meterHeld = style({
  position: "absolute",
  zIndex: 1,
  background: vars.color.fg,
  // Dark until something was held: at 0 it would sit on the first segment for good.
  opacity: "min(1, calc(var(--meter-held, 0) * 1000))",
  selectors: {
    [`${meter}[data-orientation="horizontal"] &`]: {
      insetBlock: 0,
      left: "calc(var(--meter-held, 0) * 100%)",
      width: 3,
      marginLeft: -3,
    },
    [`${meter}[data-orientation="vertical"] &`]: {
      insetInline: 0,
      bottom: "calc(var(--meter-held, 0) * 100%)",
      height: 3,
      marginBottom: -3,
    },
  },
});

/** The clip light: dark until the sound passes full scale, then red for as long as its host says. */
export const meterClip = style({
  width: 7,
  height: 7,
  borderRadius: vars.radius.sm,
  background: `color-mix(in oklab, ${vars.color.fg} 16%, transparent)`,
  selectors: {
    [`${meter}[data-clipping] &`]: { background: ledRed, boxShadow: `0 0 6px ${ledRed}` },
    [`${meter}[data-orientation="horizontal"] &`]: { gridColumn: "2", gridRow: "1" },
    [`${meter}[data-orientation="vertical"] &`]: { gridRow: "1" },
  },
});

/** How much is taken away (a limiter, a duck): filled from the travel's end back, as a compressor's. */
export const meterReduction = style({
  position: "relative",
  background: vars.color.surface["0"],
  selectors: {
    [`${meter}[data-orientation="horizontal"] &`]: {
      gridColumn: "1",
      height: 5,
      maskImage: segments("right"),
    },
    [`${meter}[data-orientation="vertical"] &`]: {
      gridRow: "2",
      width: 5,
      height: "100%",
      maskImage: segments("top"),
    },
    "&::after": { content: "", position: "absolute", background: amber },
    [`${meter}[data-orientation="horizontal"] &::after`]: {
      insetBlock: 0,
      right: 0,
      width: "calc(var(--meter-reduction, 0) * 100%)",
    },
    [`${meter}[data-orientation="vertical"] &::after`]: {
      insetInline: 0,
      top: 0,
      height: "calc(var(--meter-reduction, 0) * 100%)",
    },
  },
});
