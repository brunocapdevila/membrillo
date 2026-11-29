// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const applied: string[] = [];
vi.mock("../src/presets/lazy.ts", () => ({
  presetNames: ["workbench", "contrast"],
  applyPresetTheme: (_root: HTMLElement, theme: string) => {
    applied.push(theme);
    return Promise.resolve();
  },
}));
vi.mock("../src/theme/modes.css.ts", () => ({
  colorMode: { system: "m-system", light: "m-light", dark: "m-dark" },
  density: { compact: "d-c", regular: "d-r", comfortable: "d-k" },
}));

const { createAppearance } = await import("../src/appearance/appearance.ts");

beforeEach(() => {
  applied.length = 0;
  localStorage.clear();
  window.matchMedia = ((query: string) => ({
    matches: query === "(prefers-contrast: more)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  globalThis.matchMedia = window.matchMedia;
});

describe("review 1005: more contrast", () => {
  it("choosing only a mode keeps following the system's contrast", () => {
    const store = createAppearance({ storageKey: "k", defaults: { theme: "workbench" } });
    store.attach();
    expect(applied.at(-1)).toBe("contrast");
    store.set({ mode: "dark" });
    expect(applied.at(-1)).toBe("contrast");
    const again = createAppearance({ storageKey: "k", defaults: { theme: "workbench" } });
    again.attach();
    expect(applied.at(-1)).toBe("contrast");
  });

  it("previewing the default theme shows the default theme", () => {
    const store = createAppearance({ storageKey: "k", defaults: { theme: "workbench" } });
    store.attach();
    store.preview({ theme: "workbench" });
    expect(applied.at(-1)).toBe("workbench");
  });

  it("with no storageKey, choosing the default theme shows it", () => {
    const store = createAppearance({ defaults: { theme: "workbench" } });
    store.attach();
    store.set({ theme: "workbench" });
    expect(applied.at(-1)).toBe("workbench");
  });
});
