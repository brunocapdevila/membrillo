/**
 * Selectors for interaction states. Each matches React Aria's data attribute
 * and the native state, so recipes style React components and plain HTML alike.
 */

export const hovered = "&[data-hovered], &:hover:not(:disabled, [data-disabled])";
export const pressed = "&[data-pressed], &:active:not(:disabled, [data-disabled])";
export const focusVisible = "&[data-focus-visible], &:focus-visible";
export const disabled = "&[data-disabled], &:disabled";
export const selected = "&[data-selected], &[aria-pressed=true]";
export const open = "&[data-open], &[aria-expanded=true]";
/** Keyboard or pointer focus inside a collection: a menu item, an option. */
export const focused = "&[data-focused]";

/**
 * Under forced colours a selection drawn as a background is drawn away: a row, an option or a
 * tree item adds this for its selected selector, so it shows in the system's Highlight.
 */
export const forcedSelected = (selector: string) => ({
  "@media": {
    "(forced-colors: active)": {
      selectors: {
        [selector]: {
          forcedColorAdjust: "none" as const,
          background: "Highlight",
          color: "HighlightText",
        },
      },
    },
  },
});
