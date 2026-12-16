/**
 * Colours for things of a kind told apart by colour (a song's tracks, a chart's series): hues
 * round the wheel, each as vivid as the others by the screen's own measure, apart from one
 * another for eyes that tell red from green and for eyes that do not, and clear of the hues a
 * theme keeps for meaning (its accent). Pure functions: no CSS is generated here.
 */
import { lightDark, oklch } from "./palette.ts";

import { inGamut, labOf, linearOf, maxChroma, toLab, type Lab, type Rgb } from "./gamut.ts";

export { inGamut, maxChroma };

/**
 * A colour as an eye without one cone sees it (Viénot, Brettel and Mollon's reduction, 1999):
 * `protan` without the long cone, `deutan` without the middle one. In and out as linear sRGB.
 */
const dichromat = {
  protan: ([r, g, b]: Rgb): Rgb => [
    0.11238 * r + 0.88762 * g,
    0.11238 * r + 0.88762 * g,
    0.00401 * r - 0.00401 * g + b,
  ],
  deutan: ([r, g, b]: Rgb): Rgb => [
    0.29275 * r + 0.70725 * g,
    0.29275 * r + 0.70725 * g,
    -0.02234 * r + 0.02234 * g + b,
  ],
} as const;
export type Vision = "full" | keyof typeof dichromat;

/** How far apart two colours look (OKLab's distance), to an eye of a `vision`. */
export function apart(one: Lab, other: Lab, vision: Vision = "full"): number {
  const seen = (lab: Lab) =>
    vision === "full" ? lab : labOf(dichromat[vision](linearOf(lab).map(clamp) as unknown as Rgb));
  const [a, b] = [seen(one), seen(other)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export interface CategoryOptions {
  /** Hues kept for meaning (a theme's accent, its danger): the categories stand clear of them. */
  avoid?: readonly number[];
  /** Each one's lightness in light mode and in dark, before it is spread: 0.62 and 0.76. */
  lightness?: readonly [light: number, dark: number];
  /** Each one's chroma, as a share of what the screen shows at its hue: 0.7. */
  vivid?: number;
  /** The most chroma any has, so a hue the screen shows widely (a magenta) does not shout: 0.16. */
  most?: number;
}

export interface Category {
  hue: number;
  /** `[lightness, chroma]` in light mode and in dark. */
  light: readonly [number, number];
  dark: readonly [number, number];
  /** The colour for either scheme: `light-dark(oklch(…), oklch(…))`. */
  css: string;
}

const turn = (hue: number) => ((hue % 360) + 360) % 360;
const between = (one: number, other: number) => {
  const d = Math.abs(turn(one) - turn(other));
  return Math.min(d, 360 - d);
};

/** The lightnesses a category may take round the base: a step under, the base, a step over. */
const spread = [-0.05, 0, 0.05] as const;

/**
 * `count` colours for categories, in the order to give them out: neighbours in the list are far
 * apart on the wheel, so the first few are the most different. Each is as vivid as the screen
 * allows at its hue, by the same share; hues that an eye without red or green cones confuses are
 * set apart in lightness instead.
 */
export function categories(count: number, options: CategoryOptions = {}): Category[] {
  const { avoid = [], lightness = [0.62, 0.76], vivid = 0.7, most = 0.16 } = options;
  if (count < 1) return [];
  const gap = 360 / count;
  // The wheel turned to where the categories stand furthest from the hues kept for meaning.
  let start = 0;
  let clear = -1;
  for (let offset = 0; offset < gap; offset += 1) {
    const nearest = Math.min(
      360,
      ...avoid.flatMap((kept) =>
        Array.from({ length: count }, (_, i) => between(offset + i * gap, kept)),
      ),
    );
    if (nearest > clear) [start, clear] = [offset, nearest];
  }
  // Given out by a stride near the golden angle, coprime with the count: each next one is far
  // from the last, and all are reached.
  const coprime = (a: number, b: number): boolean => (b === 0 ? a === 1 : coprime(b, a % b));
  let stride = Math.max(1, Math.round(count * 0.382));
  while (!coprime(stride, count)) stride += 1;
  const hues = Array.from({ length: count }, (_, i) => turn(start + ((i * stride) % count) * gap));

  const chromaAt = (at: number, hue: number) => Math.min(most, vivid * maxChroma(at, hue));
  const labAt = (hue: number, at: number) => toLab(at, chromaAt(at, hue), hue);
  // Each one's lightness, in turn: the step that keeps it furthest from those already placed,
  // for the eye that tells them apart least.
  const placed: { hue: number; step: number }[] = [];
  for (const hue of hues) {
    let best = 0;
    let far = -1;
    for (const step of spread) {
      const mine = labAt(hue, lightness[0] + step);
      const nearest = Math.min(
        1,
        ...placed.flatMap((other) => {
          const theirs = labAt(other.hue, lightness[0] + other.step);
          return (["full", "protan", "deutan"] as const).map((vision) =>
            apart(mine, theirs, vision),
          );
        }),
      );
      // The base on a tie: no spread where none is needed.
      if (nearest > far + 1e-9 || (Math.abs(nearest - far) <= 1e-9 && step === 0))
        [best, far] = [step, nearest];
    }
    placed.push({ hue, step: best });
  }
  return placed.map(({ hue, step }) => {
    const [light, dark] = [lightness[0] + step, lightness[1] + step] as const;
    const pair = [
      [light, chromaAt(light, hue)],
      [dark, chromaAt(dark, hue) * 0.85],
    ] as const;
    return {
      hue,
      light: pair[0],
      dark: pair[1],
      css: lightDark(oklch(pair[0][0], pair[0][1], hue), oklch(pair[1][0], pair[1][1], hue)),
    };
  });
}
