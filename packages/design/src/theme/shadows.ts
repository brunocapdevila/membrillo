/**
 * Smooth shadows after Josh W. Comeau ("Designing Beautiful Shadows in CSS"):
 * one elevation is several stacked layers whose offsets grow along a curve,
 * blur follows the offset, larger layers pull in with a negative spread, and
 * the colour is tinted to the background rather than black.
 */

export interface LayeredShadow {
  /** Number of stacked layers: more layers, smoother falloff. */
  layers: number;
  /** Vertical offset of the farthest layer, in px. */
  offset: number;
  /** Opacity of each layer, 0 to 1. */
  opacity: number;
  /** Spread of the farthest layer, in px (negative pulls the shadow in). */
  spread: number;
}

/** Light from the top left: x moves half as far as y. */
const lightRatio = 0.5;
/** Blur relative to the vertical offset. */
const blurRatio = 1.26;
/** The nearest layer: a crisp contact shadow. */
const nearest = 0.5;
/**
 * How fast offsets grow from layer to layer: exponential, fitted to the
 * palettes Comeau's generator produces (each layer about 1.6 times the last).
 */
const growth = 3.6;
const curve = (t: number) => (2 ** (growth * t) - 1) / (2 ** growth - 1);

const px = (value: number) => `${Number(value.toFixed(1))}px`;

/**
 * The `box-shadow` layers of one elevation. `color` is any CSS colour,
 * including a `var()` or `light-dark()`; each layer mixes it to `opacity`.
 */
export function layeredShadow(color: string, { layers, offset, opacity, spread }: LayeredShadow) {
  const tint = `color-mix(in oklch, ${color} ${Math.round(opacity * 100)}%, transparent)`;
  const out: string[] = [];
  for (let i = 0; i < layers; i++) {
    const t = layers === 1 ? 1 : i / (layers - 1);
    const y = Math.max(nearest, offset * curve(t));
    const layerSpread = i === 0 ? 0 : spread * t;
    out.push(`${px(y * lightRatio)} ${px(y)} ${px(y * blurRatio)} ${px(layerSpread)} ${tint}`);
  }
  return out.join(", ");
}

/** The stock elevations: low for buttons and cards, medium for menus, high for windows. */
export const elevations = {
  low: { layers: 3, offset: 2, opacity: 0.34, spread: -2.5 },
  medium: { layers: 4, offset: 10, opacity: 0.36, spread: -2.5 },
  // Its many layers pile up near the edge: each is light, or a window stands in a black halo.
  high: { layers: 8, offset: 36, opacity: 0.12, spread: -2.5 },
} satisfies Record<string, LayeredShadow>;
