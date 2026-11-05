import { vars } from "../theme/contract.css.ts";

/** The focus ring: drawn outside the box, so it never shifts layout. */
const offset = "1px";
export const focusRing = {
  outline: `${vars.border.thick} solid ${vars.color.focusRing}`,
  outlineOffset: offset,
} as const;

/** How far the focus ring reaches outside its box: the room a tight container leaves for it. */
export const focusRingReach = `calc(${vars.border.thick} + ${offset})`;
