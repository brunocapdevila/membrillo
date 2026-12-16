import {
  type AppearanceStore,
  colorModes,
  contrasts,
  contrastTitles,
  densities,
  densityTitles,
  modeTitles,
  structures,
  structureTitles,
  themeTitle,
} from "@membrillo/design/appearance";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Command } from "./commands.ts";
import { useCommandList } from "./keyboard.tsx";
import type { MenuEntry } from "./menu-bar.tsx";

/** What an appearance shows now (a preview included), as it changes. */
export function useAppearance(store: AppearanceStore) {
  return useSyncExternalStore(store.subscribe, store.shown);
}

/**
 * View › Theme, Mode, Density and Structure, for a menu bar: one command each, as
 * `AppearanceCommands` registers them.
 */
export function appearanceMenus(store: AppearanceStore): MenuEntry[] {
  return [
    { label: "Theme", items: store.themes.map((id) => ({ command: `view.theme.${id}` })) },
    { label: "Mode", items: colorModes.map((id) => ({ command: `view.mode.${id}` })) },
    { label: "Density", items: densities.map((id) => ({ command: `view.density.${id}` })) },
    { label: "Contrast", items: contrasts.map((id) => ({ command: `view.contrast.${id}` })) },
    { label: "Structure", items: structures.map((id) => ({ command: `view.structure.${id}` })) },
  ];
}

/**
 * Shows `store` on its root while mounted, and registers a command for each
 * theme, mode, density and structure: a ✓ on the one chosen, previewed while the
 * palette rests on it (`appearanceMenus` lists them for a menu bar).
 */
export function AppearanceCommands({ store }: { store: AppearanceStore }) {
  useEffect(() => store.attach(), [store]);
  const chosen = useSyncExternalStore(store.subscribe, store.chosen);
  const commands = useMemo((): Command[] => {
    const tick = (on: boolean, title: string) => `${on ? "✓ " : ""}${title}`;
    return [
      ...store.themes.map((theme) => ({
        id: `view.theme.${theme}`,
        title: tick(chosen.theme === theme, themeTitle(theme)),
        category: "Theme",
        run: () => store.set({ theme }),
        preview: () => store.preview({ theme }),
      })),
      ...colorModes.map((mode) => ({
        id: `view.mode.${mode}`,
        title: tick(chosen.mode === mode, modeTitles[mode]),
        category: "Mode",
        run: () => store.set({ mode }),
        preview: () => store.preview({ mode }),
      })),
      ...densities.map((density) => ({
        id: `view.density.${density}`,
        title: tick(chosen.density === density, densityTitles[density]),
        category: "Density",
        run: () => store.set({ density }),
        preview: () => store.preview({ density }),
      })),
      ...contrasts.map((contrast) => ({
        id: `view.contrast.${contrast}`,
        // Normal is what none chosen shows, unless the system asks for less.
        title: tick(chosen.contrast === contrast, contrastTitles[contrast]),
        category: "Contrast",
        run: () => store.set({ contrast }),
        preview: () => store.preview({ contrast }),
      })),
      ...structures.map((structure) => ({
        id: `view.structure.${structure}`,
        title: tick(chosen.structure === structure, structureTitles[structure]),
        category: "Structure",
        run: () => store.set({ structure }),
        preview: () => store.preview({ structure }),
      })),
    ];
  }, [store, chosen]);
  useCommandList(commands);
  return null;
}
