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

/** The lightness (OKLCH) under which a fill gets lighter: darker would not show. */
const nearBlack = 0.25;

/**
 * `ground` moved by `step` of lightness: darker, as the theme's fills, or lighter from near black,
 * to `least` at least, since a step up from black itself is not seen.
 */
const moved = (ground: string, step: number, least: number) => {
  const dark = `clamp(0, (${nearBlack} - l) * 1000, 1)`;
  const lighter = `max(l + ${step}, ${least})`;
  return `oklch(from ${ground} calc(l - ${step} + ${dark} * (${lighter} - l + ${step})) c h)`;
};

/**
 * The `vars` of a style (or a `style` attribute) that fills the solid buttons in it, or the one it
 * is on, with `ground` under text of `ink`: `style({ vars: buttonFill({ ground, ink }) })`.
 * Start the two from 7:1 and they hold 4.5:1 hovered and pressed; light text on a fill that is not
 * near black can start from 4.5:1, its fill only getting darker.
 */
export const buttonFill = ({
  ground,
  ink,
}: {
  ground: string;
  ink: string;
}): Record<string, string> => ({
  [buttonFillVars.ground]: ground,
  [buttonFillVars.hovered]: moved(ground, 0.06, 0.2),
  [buttonFillVars.pressed]: moved(ground, 0.1, 0.27),
  [buttonFillVars.ink]: ink,
});
