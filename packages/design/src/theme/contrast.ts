/**
 * WCAG contrast between colours written as `oklch(L C H)`, the form the
 * palette produces. Colours outside sRGB are clipped, as a screen would.
 */
const parse = (color: string) => {
  const match = /oklch\(([\d.]+) ([\d.]+) ([\d.]+)/.exec(color);
  if (!match) throw new Error(`Not an oklch() colour: ${color}`);
  return match.slice(1, 4).map(Number) as [number, number, number];
};

/** Relative luminance, 0 for black to 1 for white. */
export function luminance(color: string): number {
  const [lightness, chroma, hue] = parse(color);
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  // OKLab to linear sRGB (Björn Ottosson's matrices).
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (value: number) => Math.min(1, Math.max(0, value));
  const red = clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const green = clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const blue = clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The contrast ratio of two colours, 1 to 21: 4.5 is WCAG AA for text, 3 for large text and UI. */
export function contrastRatio(one: string, other: string): number {
  const [light, dark] = [luminance(one), luminance(other)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** The light and dark sides of a `light-dark()` value; a plain colour is both. */
export function sidesOf(value: string): [light: string, dark: string] {
  const match = /^light-dark\((oklch\([^)]*\)), (oklch\([^)]*\))\)$/.exec(value);
  return match ? [match[1]!, match[2]!] : [value, value];
}

/**
 * The lightest lightness, from `start` down in steps of 0.005, at which light
 * `text` on `colorAt(lightness)` reaches `ratio`: a fill darkened only as far
 * as its text needs, along its ramp. Throws when not even its black does.
 */
export function lightnessFor(
  text: string,
  start: number,
  colorAt: (lightness: number) => string,
  ratio: number,
): number {
  for (
    let lightness = start;
    lightness >= 0;
    lightness = Math.round((lightness - 0.005) * 1000) / 1000
  )
    if (contrastRatio(text, colorAt(lightness)) >= ratio) return lightness;
  throw new Error(`No lightness under ${start} makes ${text} reach ${ratio}:1`);
}
