import { applyPresetTheme, presetNames } from "../presets/lazy.ts";
import { presetTitles, type PresetName } from "../presets/names.ts";
import { colorMode, contrastLevel, density, structure } from "../theme/modes.css.ts";
import {
  type Appearance,
  type AppearanceState,
  type ColorMode,
  type Contrast,
  type Density,
  type Structure,
  createAppearanceState,
  shownTheme,
} from "./state.ts";

export {
  colorModes,
  contrasts,
  densities,
  structures,
  type Appearance,
  type ColorMode,
  type Contrast,
  type Density,
  type Structure,
} from "./state.ts";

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
export const contrastTitles: Record<Contrast, string> = {
  soft: "Soft",
  normal: "Normal",
  strong: "Strong",
};
export const structureTitles: Record<Structure, string> = {
  tiles: "Tiles",
  lines: "Lines",
};
export const themeTitle = (theme: AppearanceTheme) =>
  theme === "stock" ? "Stock" : presetTitles[theme];

/**
 * An app's look on `root`: a preset (its stylesheet loaded when worn), a
 * colour mode, a density and a structure, kept under `storageKey` in localStorage (nothing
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
  // The browser's own chrome (a phone's address bar, an installed app's title bar) in the page's
  // colour: the body's, as the theme and mode now draw it.
  const tintBrowser = () => {
    const page = root.ownerDocument;
    if (!page.body) return;
    let meta = page.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = page.createElement("meta");
      meta.name = "theme-color";
      page.head.append(meta);
    }
    meta.content = getComputedStyle(page.body).backgroundColor;
  };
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
  const contrastClasses = Object.values(contrastLevel);
  const structureClasses = Object.values(structure);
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
      // The page's head may have set the stored mode before the first paint: the classes say it now.
      root.style.removeProperty("color-scheme");
      root.classList.remove(
        ...modeClasses,
        ...densityClasses,
        ...contrastClasses,
        ...structureClasses,
      );
      // The theme's stylesheet arrives when it can: the one before stays until then.
      shown = applyPresetTheme(root, appearance ? themeOf(appearance) : "stock")
        .then(tintBrowser)
        .catch(onError);
      if (appearance?.mode) root.classList.add(colorMode[appearance.mode]);
      if (appearance?.density) root.classList.add(density[appearance.density]);
      if (appearance?.contrast) root.classList.add(contrastLevel[appearance.contrast]);
      if (appearance?.structure) root.classList.add(structure[appearance.structure]);
    },
  });
  // The system turning light or dark repaints a page in the system's mode: its tint follows; its
  // contrast changing shows the page again by it. Listened to while shown, never after.
  const scheme =
    typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : undefined;
  const schemeChanged = () => {
    if (showing) shown = shown.then(tintBrowser).catch(onError);
  };
  const contrastChanged = () => {
    if (showing) shown = applyPresetTheme(root, themeOf(showing)).then(tintBrowser).catch(onError);
  };
  let listening = 0;
  return {
    ...state,
    attach() {
      const stop = state.attach();
      if (listening++ === 0) {
        scheme?.addEventListener("change", schemeChanged);
        contrast?.addEventListener("change", contrastChanged);
      }
      return () => {
        stop();
        if (--listening > 0) return;
        scheme?.removeEventListener("change", schemeChanged);
        contrast?.removeEventListener("change", contrastChanged);
      };
    },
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
