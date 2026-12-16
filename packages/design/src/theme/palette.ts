/**
 * Colour ramps in OKLCH: a hue and a chroma make eleven steps, light to dark,
 * of even perceived lightness. Pure functions: no CSS is generated here.
 */
import { maxChroma, peakOf } from "./gamut.ts";

export const rampSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type RampStep = (typeof rampSteps)[number];
export type Ramp = Record<RampStep, string>;

/** Perceived lightness of each step, near white at 50 to near black at 950. */
export const lightnessOf: Record<RampStep, number> = {
  50: 0.975,
  100: 0.94,
  200: 0.88,
  300: 0.8,
  400: 0.71,
  500: 0.62,
  600: 0.54,
  700: 0.46,
  800: 0.38,
  900: 0.3,
  950: 0.22,
};

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** An `oklch()` colour, with an alpha when one is given. */
export const oklch = (lightness: number, chroma: number, hue: number, alpha?: number) =>
  `oklch(${round(lightness, 4)} ${round(chroma, 4)} ${round(hue, 2)}${
    alpha === undefined ? "" : ` / ${round(alpha, 3)}`
  })`;

/**
 * A ramp of one hue. Chroma peaks where the hue itself is most vivid and fades towards white and
 * black, as real pigments do, so the ends stay usable as backgrounds and text.
 */
export function ramp(hue: number, chroma: number): Ramp {
  const out = {} as Ramp;
  for (const step of rampSteps) out[step] = rampColor(hue, chroma, lightnessOf[step]);
  return out;
}

/** The hue painters call warmest: lights lean to it, darks away. */
const warm = 100;
/** The most a ramp's hue leans, in degrees, at its lightest and at its darkest. */
const lean = 6;

/**
 * A ramp's hue at a lightness: a few degrees towards yellow in its lights and away from it in
 * its darks (a red's tints lean orange and its shades crimson, a green's lean lime and teal), as
 * a hue held still seems to shift along its ramp. A yellow, and its opposite, stay put.
 */
export function rampHue(hue: number, lightness: number): number {
  const away = ((((warm - hue) % 360) + 540) % 360) - 180;
  const turn =
    lean * Math.sin((away * Math.PI) / 180) * Math.max(-1, Math.min(1, (lightness - 0.6) / 0.4));
  return (((hue + turn) % 360) + 360) % 360;
}

/**
 * The lightness a hue is most vivid at, smoothed: the mean over the hues a few degrees either
 * side, and between whole degrees a blend. The screen's own peak jumps at its primaries (a
 * blue's from 0.52 to 0.44 within a degree), and a seed turned by a hair must not move a ramp.
 */
function peakLightness(hue: number): number {
  const near = (whole: number) => {
    let sum = 0;
    for (let off = -6; off <= 6; off++) sum += peakOf(whole + off)[0];
    return sum / 13;
  };
  const whole = Math.floor(hue);
  const share = hue - whole;
  return near(whole) * (1 - share) + near(whole + 1) * share;
}

/**
 * How much of its chroma a ramp keeps at a lightness: all of it at its peak, fading to a floor
 * at white and at black. The peak sits between the middle and where a screen shows the hue most
 * vivid: a yellow's is light (0.78), a blue's just under the middle (0.47), so a yellow's tints
 * are vivid and its shades brown, a blue's the other way.
 */
function fadeAt(hue: number, lightness: number): number {
  const peak = 0.5 + (peakLightness(hue) - 0.5) * 0.6;
  const off = lightness < peak ? (peak - lightness) / peak : (lightness - peak) / (1 - peak);
  return Math.max(0.15, 1 - off * off);
}

/**
 * A ramp's colour at any lightness, not only at its steps: its hue leaning as `rampHue` says,
 * its chroma faded as `fadeAt` says and never more than an sRGB screen shows there, so no step
 * is clipped by the browser to another colour. `share` keeps that much of the result: a quieter
 * ramp of the same shape (dark mode's), where a smaller seed would change nothing at a step the
 * screen already limits.
 */
export function rampColor(hue: number, chroma: number, lightness: number, share = 1): string {
  // The hue and lightness as written (rounded), so what is written is what was measured; and a
  // hair inside the edge, where the search for it ends.
  const at = round(rampHue(hue, lightness), 2);
  const most = Math.max(0, Math.floor((maxChroma(round(lightness, 4), at) - 0.001) * 1e4) / 1e4);
  return oklch(lightness, Math.min(chroma * fadeAt(hue, lightness), most) * share, at);
}

/** A value that follows the colour scheme: `light` in light mode, `dark` in dark. */
export const lightDark = (light: string, dark: string) => `light-dark(${light}, ${dark})`;
