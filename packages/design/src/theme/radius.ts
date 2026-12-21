/**
 * Nested border radius that stays concentric. A box inside a rounded box,
 * inset by padding and border, curves around the same centre only if its
 * radius is the outer radius minus that inset; floored at zero, since a
 * negative radius is no corner at all.
 *
 * Values are CSS lengths, tokens or `var()`s: the subtraction happens in
 * `calc()`, so it holds in any unit and under any density.
 */

/** Padding on each side, as CSS lengths. */
export interface Sides {
  top: string;
  right: string;
  bottom: string;
  left: string;
}

const minus = (outer: string, ...insets: string[]) =>
  `max(0px, calc(${[outer, ...insets].join(" - ")}))`;

/**
 * The radius of a box nested in one with radius `outer`, inset by `inset`
 * (padding) and `border` (the outer box's border width).
 *
 * With equal insets every corner is round. With uneven insets each corner is
 * an ellipse, its horizontal radius losing the side inset and its vertical
 * radius the top or bottom one: still concentric, to the pixel.
 */
export function nestedRadius(outer: string, inset: string | Sides, border = "0px"): string {
  if (typeof inset === "string") return minus(outer, inset, border);
  const { top, right, bottom, left } = inset;
  const horizontal = [left, right, right, left].map((side) => minus(outer, side, border));
  const vertical = [top, top, bottom, bottom].map((side) => minus(outer, side, border));
  return `${horizontal.join(" ")} / ${vertical.join(" ")}`;
}

/**
 * The radius of a box around others: the innermost radius plus every inset on
 * the way out. Building outwards keeps every corner round and concentric;
 * subtracting inwards from a small radius runs out after a level or two.
 */
export const radiusAround = (inner: string, insets: readonly string[]) =>
  insets.length === 0 ? inner : `calc(${[inner, ...insets].join(" + ")})`;

/**
 * The radius several boxes in: the outer radius minus every inset on the way
 * (each box's padding plus border), for chains deeper than one level.
 */
export const radiusThrough = (outer: string, insets: readonly string[]) =>
  insets.length === 0 ? outer : minus(outer, ...insets);

/**
 * A circle's or a capsule's corners (`radius.full`, `50%`): round whatever the theme's
 * `corner.shape`, which would square them off.
 */
export const roundCorners = (radius: string) =>
  // `corner-shape` is not yet in csstype's properties.
  ({ borderRadius: radius, cornerShape: "round" }) as { borderRadius: string };
