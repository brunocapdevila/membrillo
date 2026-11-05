/**
 * WCAG contrast between colours written as `oklch(L C H)`, the form the
 * palette produces. Colours outside sRGB are clipped, as a screen would.
 */
const parse = (color: string) => {
  const match = /oklch\(([\d.]+) ([\d.]+) ([\d.]+)/.exec(color);
  if (!match) throw new Error(`Not an oklch() colour: ${color}`);
  return match.slice(1, 4).map(Number) as [number, number, number];
};

const clip = (value: number) => Math.min(1, Math.max(0, value));

/** Linear sRGB, clipped, of an `oklch()` colour. */
function linearRgb(color: string): [number, number, number] {
  const [lightness, chroma, hue] = parse(color);
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  // OKLab to linear sRGB (Björn Ottosson's matrices).
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/** Relative luminance, 0 for black to 1 for white. */
export function luminance(color: string): number {
  const [red, green, blue] = linearRgb(color);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** The alpha of an `oklch()` colour, 1 when it has none: a number or a percentage. */
export function alphaOf(color: string): number {
  const match = /\/\s*([\d.]+)(%?)\s*\)/.exec(color);
  if (match) return Number(match[1]) / (match[2] ? 100 : 1);
  if (color.includes("/")) throw new Error(`Unreadable alpha in ${color}`);
  return 1;
}

/** Linear sRGB as an `oklch()` colour. */
function fromLinear(r: number, g: number, b: number): string {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(a, bb);
  const hue = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return `oklch(${lightness.toFixed(5)} ${chroma.toFixed(5)} ${hue.toFixed(3)})`;
}

/** A `#rrggbb` colour as `oklch()`, the form the contrast checks read. */
export function fromHex(hex: string): string {
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const [r, g, b] = match.slice(1).map((pair) => decode(parseInt(pair, 16) / 255)) as [
    number,
    number,
    number,
  ];
  return fromLinear(r, g, b);
}

/** `from` moved `amount` (0 to 1) of the way to `to`, as the browser would blend them. */
export const mix = (from: string, to: string, amount: number) =>
  flatten(to.replace(/\)$/, ` / ${amount})`), from);

/**
 * `text` at the nearest lightness (its chroma and hue kept) that reads at
 * `ratio` on every background: lighter when it is the lighter, darker when
 * the darker. Unchanged when it reads already.
 */
export function readableOn(text: string, backgrounds: readonly string[], ratio: number): string {
  const worst = (color: string) =>
    Math.min(...backgrounds.map((background) => contrastRatio(color, background)));
  if (worst(text) >= ratio) return text;
  const [lightness, chroma, hue] = parse(text);
  const average = backgrounds.reduce((sum, b) => sum + luminance(b), 0) / backgrounds.length;
  const step = luminance(text) > average ? 0.005 : -0.005;
  for (let at = lightness + step; at >= 0 && at <= 1; at += step) {
    const color = `oklch(${at.toFixed(4)} ${chroma} ${hue})`;
    if (worst(color) >= ratio) return color;
  }
  throw new Error(`No lightness makes ${text} read at ${ratio}:1 on all of its backgrounds`);
}

/**
 * A translucent colour over an opaque one, as the browser paints it (blended
 * in gamma-encoded sRGB), back as an opaque `oklch()`: what text on glass is
 * read against.
 */
export function flatten(top: string, bottom: string): string {
  const alpha = alphaOf(top);
  const over = linearRgb(top);
  const under = linearRgb(bottom);
  const [r, g, b] = over.map((v, i) =>
    decode(alpha * encode(v) + (1 - alpha) * encode(under[i]!)),
  ) as [number, number, number];
  return fromLinear(r, g, b);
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
