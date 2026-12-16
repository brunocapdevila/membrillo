// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("../src/presets/lazy.ts", () => ({
  presetNames: ["workbench", "contrast"],
  applyPresetTheme: () => Promise.resolve(),
}));
vi.mock("../src/theme/modes.css.ts", () => ({
  colorMode: { system: "m-system", light: "m-light", dark: "m-dark" },
  density: { compact: "d-c", regular: "d-r", comfortable: "d-k" },
  contrastLevel: { soft: "c-s", normal: "c-n", strong: "c-g" },
  structure: { tiles: "s-t", lines: "s-l" },
}));

const { createAppearance } = await import("../src/appearance/appearance.ts");

describe("an appearance's system listeners", () => {
  it("are gone once each store is detached", () => {
    const live = new Map<string, Set<unknown>>();
    const media = (query: string) => {
      const set = live.get(query) ?? new Set();
      live.set(query, set);
      return {
        matches: false,
        media: query,
        addEventListener: (_: string, fn: unknown) => set.add(fn),
        removeEventListener: (_: string, fn: unknown) => set.delete(fn),
      };
    };
    window.matchMedia = media as unknown as typeof window.matchMedia;
    globalThis.matchMedia = window.matchMedia;
    for (let i = 0; i < 3; i++) {
      const store = createAppearance({ defaults: { theme: "workbench" } });
      const detach = store.attach();
      detach();
    }
    const counts = Object.fromEntries([...live].map(([query, set]) => [query, set.size]));
    expect(counts).toEqual({
      "(prefers-color-scheme: dark)": 0,
      "(prefers-contrast: more)": 0,
    });
  });
});
