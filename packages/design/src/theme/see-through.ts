import { vars } from "./contract.css.ts";

/**
 * A surface that lets a little of what is behind it show, frosted: spread into a style. The
 * panel's tone, solid, for who asks the system for less transparency; a high-contrast theme's
 * tokens are solid already.
 */
export const seeThrough = {
  background: vars.color.seeThrough,
  backdropFilter: vars.backdrop.seeThrough,
  WebkitBackdropFilter: vars.backdrop.seeThrough,
  "@media": {
    "(prefers-reduced-transparency: reduce)": {
      background: vars.color.role.panel,
      backdropFilter: "none",
      WebkitBackdropFilter: "none",
    },
  },
} as const;
