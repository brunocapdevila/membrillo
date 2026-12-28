import { vars } from "./contract.css.ts";

const frosted = {
  background: vars.color.seeThrough,
  backdropFilter: vars.backdrop.seeThrough,
  WebkitBackdropFilter: vars.backdrop.seeThrough,
} as const;
const solid = {
  background: vars.color.role.panel,
  backdropFilter: "none",
  WebkitBackdropFilter: "none",
} as const;
const lessTransparency = "(prefers-reduced-transparency: reduce)";

/**
 * A surface that lets a little of what is behind it show, frosted: spread into a style. The
 * panel's tone, solid, for who asks the system for less transparency; a high-contrast theme's
 * tokens are solid already. What is `position: fixed` inside is placed from this surface, as in
 * anything with a `backdrop-filter`: where that matters, `seeThroughBehind`.
 */
export const seeThrough = { ...frosted, "@media": { [lessTransparency]: solid } };

/**
 * The same, drawn on a layer behind the content, so what is `position: fixed` inside (a context
 * menu's anchor, a dragged tab) is still placed from the viewport.
 */
export const seeThroughBehind = {
  isolation: "isolate",
  background: "none",
  backdropFilter: "none",
  WebkitBackdropFilter: "none",
  "::before": {
    content: "",
    position: "absolute",
    inset: 0,
    zIndex: -1,
    borderRadius: "inherit",
    ...frosted,
  },
  "@media": { [lessTransparency]: { "::before": solid } },
} as const;
