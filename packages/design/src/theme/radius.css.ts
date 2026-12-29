import { createVar, style } from "@vanilla-extract/css";
import { layers } from "./layers.ts";
import { nestedRadius } from "./radius.ts";

/**
 * Concentric corners without arithmetic at the call site: a rounded box
 * declares its radius and inset with `radiusScope`, and a child with
 * `concentric` takes the radius that follows its curve.
 */

export const outerRadius = createVar();
export const outerInset = createVar();

/** A child whose corners follow the enclosing `radiusScope`. */
export const concentric = style({
  "@layer": { [layers.utilities]: { borderRadius: nestedRadius(outerRadius, outerInset) } },
});
