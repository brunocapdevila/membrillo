import { vars } from "../theme/contract.css.ts";

/** The focus ring: drawn outside the box, so it never shifts layout. */
const offset = "1px";
export const focusRing = {
  outline: `${vars.border.thick} solid ${vars.color.focusRing}`,
  outlineOffset: offset,
} as const;

/** How far the focus ring reaches outside its box: the room a tight container leaves for it. */
export const focusRingReach = `calc(${vars.border.thick} + ${offset})`;

/**
 * Under forced colours (Windows High Contrast) the browser draws away a box-shadow and keeps an
 * outline in the system's colours: a recipe whose focus is a shadow or a border adds this for the
 * same selector, so focus still shows there. A recipe whose focus is already an outline needs none.
 */
export const forcedFocus = (selector: string) => ({
  "@media": {
    "(forced-colors: active)": {
      selectors: { [selector]: { outline: "2px solid Highlight", outlineOffset: "1px" } },
    },
  },
});
