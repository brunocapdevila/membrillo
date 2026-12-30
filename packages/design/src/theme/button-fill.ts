/**
 * A solid button in a colour of the app's own. The recipe (`styles/button`) sets its fill once for
 * each state, so an app's plain `background` hides them all; given a fill here, hovered and pressed
 * follow from it.
 */

/** What a solid button reads its colours from, before the theme's. */
export const buttonFillVars = {
  ground: "--membrillo-button-ground",
  hovered: "--membrillo-button-ground-hovered",
  pressed: "--membrillo-button-ground-pressed",
  ink: "--membrillo-button-ink",
} as const;

/** The lightness (OKLCH) under which a fill gets lighter, darker being hard to see. */
const nearBlack = 0.35;

/** `ground` moved by `step` of lightness: darker, as the theme's fills, or lighter from near black. */
const moved = (ground: string, step: number) =>
  `oklch(from ${ground} calc(l + clamp(${-step}, (${nearBlack} - l) * 1000, ${step})) c h)`;

/**
 * The `vars` of a style (or a `style` attribute) that fills the solid buttons in it, or the one it
 * is on, with `ground` under text of `ink`: `style({ vars: buttonFill({ ground, ink }) })`.
 * Hovered and pressed, light text keeps its 4.5:1 where the fill has it at rest; dark text on a
 * fill of middle lightness loses a little, so start it from 7:1.
 */
export const buttonFill = ({
  ground,
  ink,
}: {
  ground: string;
  ink: string;
}): Record<string, string> => ({
  [buttonFillVars.ground]: ground,
  [buttonFillVars.hovered]: moved(ground, 0.06),
  [buttonFillVars.pressed]: moved(ground, 0.1),
  [buttonFillVars.ink]: ink,
});
