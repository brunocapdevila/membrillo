/**
 * Colour ramps in OKLCH: a hue and a chroma make eleven steps, light to dark,
 * of even perceived lightness. Pure functions: no CSS is generated here.
 */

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
 * A ramp of one hue. Chroma peaks mid-ramp and fades towards white and black,
 * as real pigments do, so the ends stay usable as backgrounds and text.
 */
export function ramp(hue: number, chroma: number): Ramp {
  const out = {} as Ramp;
  for (const step of rampSteps) out[step] = rampColor(hue, chroma, lightnessOf[step]);
  return out;
}

/** A ramp's colour at any lightness, not only at its steps: its chroma faded as theirs is. */
export function rampColor(hue: number, chroma: number, lightness: number): string {
  const fade = Math.max(0.15, 4 * lightness * (1 - lightness));
  return oklch(lightness, chroma * fade, hue);
}

/** A value that follows the colour scheme: `light` in light mode, `dark` in dark. */
export const lightDark = (light: string, dark: string) => `light-dark(${light}, ${dark})`;
