import { applyPresetTheme, presetNames } from "../presets/lazy.ts";
import { presetTitles, type PresetName } from "../presets/names.ts";
import { colorMode, density } from "../theme/modes.css.ts";
import {
  type Appearance,
  type AppearanceState,
  type ColorMode,
  type Density,
  createAppearanceState,
  shownTheme,
} from "./state.ts";

export { colorModes, densities, type Appearance, type ColorMode, type Density } from "./state.ts";

/** A preset, or none of them: stock. */
export type AppearanceTheme = PresetName | "stock";

export interface AppearanceStore extends AppearanceState<AppearanceTheme> {
  /** Resolves once the theme shown last has its stylesheet in: render after it, and nothing flashes. */
  ready(): Promise<void>;
  /** Where it shows: its classes go there, and whatever tunes it goes there too. */
  readonly root?: HTMLElement;
}

export const modeTitles: Record<ColorMode, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};
export const densityTitles: Record<Density, string> = {
  compact: "Compact",
  regular: "Regular",
  comfortable: "Comfortable",
};
export const themeTitle = (theme: AppearanceTheme) =>
  theme === "stock" ? "Stock" : presetTitles[theme];

/**
 * An app's look on `root`: a preset (its stylesheet loaded when worn), a
 * colour mode and a density, kept under `storageKey` in localStorage (nothing
 * kept without one). It offers every preset, and stock with `stock`. Call
 * `attach()` to show it; previews are never kept.
 */
export function createAppearance({
  root = document.documentElement,
  storageKey,
  defaults,
  stock = false,
  onError = (error) => console.error(error),
}: {
  root?: HTMLElement;
  storageKey?: string;
  defaults: Appearance<AppearanceTheme>;
  /** Offers stock (no preset) among the themes. */
  stock?: boolean;
  /** A theme's stylesheet that would not load (offline, or gone after a deploy). */
  onError?: (error: unknown) => void;
}): AppearanceStore {
  const modeClasses = Object.values(colorMode);
  const read = () => {
    try {
      return storageKey ? JSON.parse(localStorage.getItem(storageKey) ?? "null") : null;
    } catch {
      return null;
    }
  };
  // The system's "more contrast", followed while the person has not chosen a theme of their own:
  // a theme picked (and kept with the look as `themeChosen`), or one shown as a preview. A mode or
  // a density picked is not a theme.
  let themeChosen = read()?.themeChosen === true;
  let previewing = false;
  const contrast =
    typeof matchMedia === "function" ? matchMedia("(prefers-contrast: more)") : undefined;
  const themeOf = (appearance: Appearance<AppearanceTheme>) =>
    shownTheme<AppearanceTheme>(appearance.theme, {
      chose: themeChosen || previewing,
      defaultTheme: defaults.theme,
      moreContrast: contrast?.matches ?? false,
      contrastTheme: (presetNames as readonly string[]).includes("contrast")
        ? ("contrast" as AppearanceTheme)
        : undefined,
    });
  let showing: Appearance<AppearanceTheme> | undefined;
  const densityClasses = Object.values(density);
  let shown: Promise<unknown> = Promise.resolve();
  const state = createAppearanceState<AppearanceTheme>({
    themes: stock ? ["stock", ...presetNames] : [...presetNames],
    defaults,
    load: read,
    save(appearance) {
      try {
        if (storageKey)
          localStorage.setItem(storageKey, JSON.stringify({ ...appearance, themeChosen }));
      } catch {
        // No storage (a private window): the look holds for this visit.
      }
    },
    show(appearance) {
      showing = appearance;
      root.classList.remove(...modeClasses, ...densityClasses);
      // The theme's stylesheet arrives when it can: the one before stays until then.
      shown = applyPresetTheme(root, appearance ? themeOf(appearance) : "stock").catch(onError);
      if (appearance?.mode) root.classList.add(colorMode[appearance.mode]);
      if (appearance?.density) root.classList.add(density[appearance.density]);
    },
  });
  // The system's setting changed while shown: shown again by it.
  contrast?.addEventListener("change", () => {
    if (showing) shown = applyPresetTheme(root, themeOf(showing)).catch(onError);
  });
  return {
    ...state,
    set(change) {
      if (change.theme !== undefined) themeChosen = true;
      state.set(change);
    },
    preview(change) {
      if (change.theme === undefined) return state.preview(change);
      previewing = true;
      const back = state.preview(change);
      return () => {
        previewing = false;
        back();
      };
    },
    root,
    ready: () => shown.then(() => undefined),
  };
}
