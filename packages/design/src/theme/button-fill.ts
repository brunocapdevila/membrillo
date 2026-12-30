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

/** How far towards its text a fill goes as the button is hovered, and pressed. */
const towardsInk = { hovered: "12%", pressed: "20%" };

/**
 * The `vars` of a style (or a `style` attribute) that fills the solid buttons in it, or the one it
 * is on, with `ground` under text of `ink`: `style({ vars: buttonFill({ ground, ink }) })`. The
 * contrast of the two is the app's to keep: hovered and pressed, the fill goes a little towards
 * the text, so start from more than 4.5:1.
 */
export const buttonFill = ({ ground, ink }: { ground: string; ink: string }) => {
  const mixed = (share: string) => `color-mix(in oklab, ${ground}, ${ink} ${share})`;
  return {
    [buttonFillVars.ground]: ground,
    [buttonFillVars.hovered]: mixed(towardsInk.hovered),
    [buttonFillVars.pressed]: mixed(towardsInk.pressed),
    [buttonFillVars.ink]: ink,
  };
};
