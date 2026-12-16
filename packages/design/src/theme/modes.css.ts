import { createVar, fallbackVar, styleVariants } from "@vanilla-extract/css";
import { densityScale, vars } from "./contract.css.ts";

/**
 * Colour mode of a subtree: every colour token is a `light-dark()`, so the mode
 * is only `color-scheme`, and modes nest (a dark panel in a light page).
 */
export const colorMode = styleVariants({
  system: { colorScheme: "light dark" },
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
});

/** Density of a subtree: scales spacing and control sizes, never type or radius. */
export const density = styleVariants({
  compact: { vars: { [densityScale]: "0.8" } },
  regular: { vars: { [densityScale]: "1" } },
  comfortable: { vars: { [densityScale]: "1.25" } },
});

/**
 * How far apart a person asks things to stand, on a root: names only. What each one sets is the
 * theme's (`createDesignSystem` writes it under the theme's class), since the roles are its own.
 */
export const contrastLevel = styleVariants({ soft: {}, normal: {}, strong: {} });

const gap = createVar();
const radius = createVar();
const canvas = createVar();
const between = createVar();
const rule = createVar();
const squircle = createVar();
const header = createVar();
const status = createVar();
const statusText = createVar();

/**
 * Structure of a subtree: how an app's panels meet. Lines: edge to edge, a line between them.
 * Tiles: rounded tiles apart on a deeper canvas, the bars around them on that canvas, no lines;
 * a tile's header its own surface, the status bar quiet text on the canvas.
 */
export const structure = styleVariants({
  // Chosen, lines are drawn: between panels and under bars and headers, whatever the theme's
  // separator (none in stock, where tones part the regions of a page left to itself).
  lines: { vars: { [between]: vars.color.border, [rule]: vars.color.border } },
  tiles: {
    vars: {
      [gap]: vars.space["1"],
      [radius]: vars.radius.lg,
      [canvas]: vars.color.role.canvas,
      [rule]: "transparent",
      [between]: canvas,
      // A squircle looks smaller than a circle's corner of the same radius: a step up the ramp.
      [squircle]: vars.radius.xl,
      [header]: vars.color.role.panel,
      [status]: "transparent",
      [statusText]: vars.color.fgMuted,
    },
  },
});

/**
 * What a structure says, for an app's shell to draw with; lines when none is set. `gap` between
 * panels (`inset` around them), `radius` a panel's corners (`squircleRadius` where the browser draws
 * `corner-shape: squircle`), `between` what shows in a gap,
 * `ground` under the panels, `bar` a bar's background around them, `rule` a bar's or a header's line,
 * `header` a panel's header, `status` and `statusText` the status bar.
 */
export const structureVars = {
  gap: fallbackVar(gap, vars.border.thin),
  inset: fallbackVar(gap, "0px"),
  radius: fallbackVar(radius, "0px"),
  squircleRadius: fallbackVar(squircle, "0px"),
  between: fallbackVar(between, vars.color.separator),
  ground: fallbackVar(canvas, vars.color.surface["0"]),
  bar: fallbackVar(canvas, vars.color.surface["1"]),
  rule: fallbackVar(rule, vars.color.separator),
  /** A side bar's edge: a firmer line than a bar's rule, between lines. */
  edge: fallbackVar(rule, vars.color.border),
  header: fallbackVar(header, vars.color.surface["2"]),
  status: fallbackVar(status, vars.color.intent.accent.solid),
  statusText: fallbackVar(statusText, vars.color.intent.accent.onSolid),
};
