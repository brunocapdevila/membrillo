/**
 * What an sRGB screen can show of OKLCH: whether a colour is on it, and how vivid a hue can be at
 * a lightness. Pure functions: no CSS is generated here.
 */

export type Lab = readonly [lightness: number, a: number, b: number];
export type Rgb = readonly [red: number, green: number, blue: number];

export const toLab = (lightness: number, chroma: number, hue: number): Lab => [
  lightness,
  chroma * Math.cos((hue * Math.PI) / 180),
  chroma * Math.sin((hue * Math.PI) / 180),
];

/** OKLab to linear sRGB, unclipped (Björn Ottosson's matrices): outside 0..1 is off the screen. */
export function linearOf([lightness, a, b]: Lab): Rgb {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function labOf([r, g, b]: Rgb): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Whether an sRGB screen can show the colour. */
export function inGamut(lightness: number, chroma: number, hue: number): boolean {
  return linearOf(toLab(lightness, chroma, hue)).every((v) => v >= -0.0005 && v <= 1.0005);
}

/** The most chroma an sRGB screen shows at a lightness and a hue. */
export function maxChroma(lightness: number, hue: number): number {
  let low = 0;
  let high = 0.4;
  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2;
    if (inGamut(lightness, middle, hue)) low = middle;
    else high = middle;
  }
  return low;
}

const peaks = new Map<number, readonly [lightness: number, chroma: number]>();

/**
 * Where a hue is most vivid on the screen, and how vivid: a yellow near white (0.96), a blue
 * below the middle (0.45). To a hundredth of lightness, the hue to a degree.
 */
export function peakOf(hue: number): readonly [lightness: number, chroma: number] {
  const key = ((Math.round(hue) % 360) + 360) % 360;
  let peak = peaks.get(key);
  if (!peak) {
    peak = [0.5, 0];
    for (let at = 0.2; at <= 0.99; at += 0.01) {
      const chroma = maxChroma(at, key);
      if (chroma > peak[1]) peak = [at, chroma];
    }
    peaks.set(key, peak);
  }
  return peak;
}
