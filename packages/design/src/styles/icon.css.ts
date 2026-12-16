import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";

/** A line icon: its line as the theme draws one (`icon.stroke`, `icon.cap`, `icon.join`). */
export const icon = style({
  strokeWidth: vars.icon.stroke,
  strokeLinecap: vars.icon.cap,
  strokeLinejoin: vars.icon.join,
});

/**
 * The line the same width on the screen at every size (`data-fixed`, an icon's unless it turns
 * `absoluteStrokeWidth` off): on each element, a copied drawing's and a caller's own alike, as
 * `vector-effect` is not inherited.
 */
globalStyle(`${icon}[data-fixed] *`, { vectorEffect: "non-scaling-stroke" });

/**
 * A dot in an icon (a question mark's, an "i"'s): a line with no length, so as large as the
 * line is wide. Heavier than the line and round whatever the theme's ends, it stays a dot.
 */
export const iconDot = style({
  strokeWidth: `calc(${vars.icon.stroke} * 1.75)`,
  strokeLinecap: "round",
});
