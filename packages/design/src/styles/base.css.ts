import { globalStyle } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { focusRing } from "./focus.ts";

/**
 * Base styles: import this file once for its side effects. Every selector is
 * wrapped in `:where()`, so any class overrides it.
 */

globalStyle("*, *::before, *::after", { boxSizing: "border-box" });

globalStyle(":where(html)", { WebkitTextSizeAdjust: "100%", textSizeAdjust: "100%" });

globalStyle(":where(body)", {
  margin: 0,
  background: vars.color.surface["0"],
  color: vars.color.fg,
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.md,
  lineHeight: vars.font.lineHeight.normal,
  WebkitFontSmoothing: "antialiased",
});

globalStyle(":where(button, input, select, textarea)", { font: "inherit", color: "inherit" });

// The one rule not wrapped in `:where()`: `hidden` must win over a recipe's
// `display` (a button's inline-flex), or hidden controls still show.
globalStyle("[hidden]:not([hidden='until-found'])", { display: "none !important" });

// A page can hide its body until these styles load, so it never shows unstyled
// (in dev, vanilla-extract's styles arrive with the scripts):
//   <style>body{visibility:hidden;animation:reveal 0s 3s forwards}@keyframes reveal{to{visibility:visible}}</style>
// This shows it again, whatever the order of the two (the animation is the
// fallback should they never load).
globalStyle("html body", { visibility: "visible" });

globalStyle(":where(:focus-visible)", focusRing);
// A control focus only landed on (a click, a popup closing; @membrillo/workbench's key ownership
// marks it) draws no keyboard ring at the next key: its Space and Enter are the app's.
globalStyle("[data-landed-focus]:focus-visible, [data-landed-focus][data-focus-visible]", {
  outline: "none !important",
});
// A checkbox, a switch, a radio: the mark is on its hidden input, the ring on the box beside it.
globalStyle("[data-focus-visible]:has(input[data-landed-focus]) *", {
  outline: "none !important",
});

globalStyle("::selection", { background: vars.color.selection });

/**
 * A line icon's stroke is a width on the screen, not on its grid: an icon drawn at 32 pixels
 * keeps the line of one at 12, where scaling with the drawing made the large ones heavy.
 */
globalStyle(
  'svg[fill="none"][stroke="currentColor"][aria-hidden] :is(path, circle, rect, line, polyline, ellipse)',
  {
    vectorEffect: "non-scaling-stroke",
  },
);
