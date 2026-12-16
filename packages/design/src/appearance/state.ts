/**
 * An app's look, apart from how it is stored or shown: a theme, a colour mode
 * a density and a structure chosen (and kept), and what a palette previews over them
 * (never kept). `appearance.ts` gives it localStorage and a root's classes.
 */

export const colorModes = ["system", "light", "dark"] as const;
export type ColorMode = (typeof colorModes)[number];
export const densities = ["compact", "regular", "comfortable"] as const;
export type Density = (typeof densities)[number];
export const contrasts = ["soft", "normal", "strong"] as const;
export type Contrast = (typeof contrasts)[number];
export const structures = ["tiles", "lines"] as const;
export type Structure = (typeof structures)[number];

/** A mode, density or structure left out follows the page around it. */
export interface Appearance<Theme extends string = string> {
  theme: Theme;
  mode?: ColorMode;
  density?: Density;
  /** How far apart surfaces stand, over the theme's own; left out, the system's wish. */
  contrast?: Contrast;
  structure?: Structure;
}

export interface AppearanceState<Theme extends string = string> {
  /** The themes it offers, in their order. */
  readonly themes: readonly Theme[];
  /** What was chosen: kept. */
  chosen: () => Appearance<Theme>;
  /** What shows: the chosen, under a preview if one is on. */
  shown: () => Appearance<Theme>;
  /** Chooses, and keeps it; takes any preview off. */
  set: (change: Partial<Appearance<Theme>>) => void;
  /** Shows `change` over the chosen until the returned function takes it back. */
  preview: (change: Partial<Appearance<Theme>>) => () => void;
  /** Told when what shows may have changed. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Shows it now and on each change, until the returned function stops it;
   * attached several times, it shows until the last stops.
   */
  attach: () => () => void;
}

export interface AppearanceOptions<Theme extends string> {
  /** The themes it offers: a saved one it does not is replaced by the default. */
  themes: readonly Theme[];
  defaults: Appearance<Theme>;
  /** What was saved, as it was saved; anything unreadable is the default. */
  load(): unknown;
  save(appearance: Appearance<Theme>): void;
  /** Puts what shows on the page; `undefined` takes it all off. */
  show(appearance: Appearance<Theme> | undefined): void;
}

const one = <T extends string>(choices: readonly T[], value: unknown): T | undefined =>
  choices.includes(value as T) ? (value as T) : undefined;

export function createAppearanceState<Theme extends string>(
  options: AppearanceOptions<Theme>,
): AppearanceState<Theme> {
  const { themes, defaults } = options;
  const saved = (options.load() ?? {}) as Record<string, unknown>;
  let chosen: Appearance<Theme> = {
    theme: one(themes, saved.theme) ?? defaults.theme,
    mode: one(colorModes, saved.mode) ?? defaults.mode,
    density: one(densities, saved.density) ?? defaults.density,
    contrast: one(contrasts, saved.contrast) ?? defaults.contrast,
    structure: one(structures, saved.structure) ?? defaults.structure,
  };
  let preview: Partial<Appearance<Theme>> | undefined;
  const listeners = new Set<() => void>();
  let shown = chosen;
  /** How many attach it: shown while any does (a page before React, and React's own). */
  let attached = 0;
  const show = () => options.show(shown);
  const tell = () => {
    shown = preview ? { ...chosen, ...preview } : chosen;
    for (const listener of listeners) listener();
  };

  return {
    themes,
    chosen: () => chosen,
    shown: () => shown,
    set(change) {
      chosen = { ...chosen, ...change };
      preview = undefined;
      options.save(chosen);
      tell();
    },
    preview(change) {
      const mine = change;
      preview = mine;
      tell();
      return () => {
        // Only its own preview: a later one, or a choice since, stays.
        if (preview !== mine) return;
        preview = undefined;
        tell();
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    attach() {
      attached += 1;
      if (attached === 1) listeners.add(show);
      show();
      let done = false;
      return () => {
        if (done) return;
        done = true;
        attached -= 1;
        if (attached > 0) return;
        listeners.delete(show);
        options.show(undefined);
      };
    },
  };
}

/**
 * The theme a page shows: the one shown, unless the person never chose one, it is the app's
 * default, and their system asks for more contrast (`prefers-contrast: more`) while a high-contrast
 * theme is offered: then that one. A theme they chose, or one they preview, always shows.
 */
export function shownTheme<Theme extends string>(
  shown: Theme,
  {
    chose,
    defaultTheme,
    moreContrast,
    contrastTheme,
  }: { chose: boolean; defaultTheme: Theme; moreContrast: boolean; contrastTheme?: Theme },
): Theme {
  return !chose && moreContrast && contrastTheme && shown === defaultTheme ? contrastTheme : shown;
}
