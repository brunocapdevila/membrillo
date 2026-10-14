import { outerInset, outerRadius } from "./radius.css.ts";

/**
 * The variables a rounded box sets for its `concentric` children: its radius,
 * and its inset (padding plus border). Spread into a style's `vars`.
 */
export const radiusScope = (radius: string, inset: string) => ({
  [outerRadius]: radius,
  [outerInset]: inset,
});
