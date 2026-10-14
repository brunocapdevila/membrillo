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
