import { vars } from "../theme/contract.css.ts";

/** The focus ring: drawn outside the box, so it never shifts layout. */
export const focusRing = {
  outline: `${vars.border.thick} solid ${vars.color.focusRing}`,
  outlineOffset: "1px",
} as const;
