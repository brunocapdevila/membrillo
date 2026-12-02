import { describe, expect, it, vi } from "vite-plus/test";
import { createAppearanceState, shownTheme, type Appearance } from "../src/appearance/state.ts";

const make = (saved: unknown, defaults: Appearance<"a" | "b"> = { theme: "a" }) => {
  const save = vi.fn();
  const show = vi.fn();
  const state = createAppearanceState<"a" | "b">({
    themes: ["a", "b"],
    defaults,
    load: () => saved,
    save,
    show,
  });
  return { state, save, show };
};

describe("an appearance", () => {
  it("reads back what was saved, and the default for whatever it cannot", () => {
    expect(make({ theme: "b", mode: "dark", density: "compact" }).state.chosen()).toEqual({
      theme: "b",
      mode: "dark",
      density: "compact",
    });
    expect(
      make(
        { theme: "gone", mode: "dim", density: 3 },
        { theme: "a", mode: "light" },
      ).state.chosen(),
    ).toEqual({ theme: "a", mode: "light", density: undefined });
    expect(make(null).state.chosen()).toEqual({ theme: "a" });
  });

  it("keeps a structure, and the default's for one it does not offer", () => {
    expect(make({ theme: "a", structure: "tiles" }).state.chosen().structure).toBe("tiles");
    expect(
      make({ theme: "a", structure: "boxes" }, { theme: "a", structure: "lines" }).state.chosen()
        .structure,
    ).toBe("lines");
    const { state, save } = make(null);
    state.set({ structure: "tiles" });
    expect(save).toHaveBeenCalledWith({ theme: "a", structure: "tiles" });
  });

  it("keeps a choice, telling its listeners", () => {
    const { state, save } = make(null);
    const listener = vi.fn();
    const stop = state.subscribe(listener);
    state.set({ density: "comfortable" });
    expect(state.chosen()).toEqual({ theme: "a", density: "comfortable" });
    expect(save).toHaveBeenCalledWith({ theme: "a", density: "comfortable" });
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    state.set({ theme: "b" });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("shows a preview over the choice, never keeping it, and takes back only its own", () => {
    const { state, save } = make({ theme: "a", mode: "light" });
    const back = state.preview({ theme: "b" });
    expect(state.shown()).toEqual({ theme: "b", mode: "light" });
    expect(state.chosen().theme).toBe("a");
    const later = state.preview({ mode: "dark" });
    back();
    expect(state.shown()).toEqual({ theme: "a", mode: "dark" });
    later();
    expect(state.shown()).toEqual({ theme: "a", mode: "light" });
    expect(save).not.toHaveBeenCalled();
    // A choice ends a preview: taking it back after changes nothing.
    const third = state.preview({ theme: "b" });
    state.set({ mode: "dark" });
    third();
    expect(state.shown()).toEqual({ theme: "a", mode: "dark" });
  });

  it("shows itself once attached, on each change, and takes itself off when detached", () => {
    const { state, show } = make({ theme: "b" });
    expect(show).not.toHaveBeenCalled();
    const detach = state.attach();
    expect(show).toHaveBeenLastCalledWith({ theme: "b" });
    state.preview({ density: "compact" });
    expect(show).toHaveBeenLastCalledWith({ theme: "b", density: "compact" });
    detach();
    expect(show).toHaveBeenLastCalledWith(undefined);
    const calls = show.mock.calls.length;
    state.set({ theme: "a" });
    expect(show).toHaveBeenCalledTimes(calls);
  });

  it("stays on the page until the last of several attachments lets go", () => {
    const { state, show } = make({ theme: "b" });
    const page = state.attach();
    const view = state.attach();
    view();
    view();
    expect(show).not.toHaveBeenCalledWith(undefined);
    state.set({ theme: "a" });
    expect(show).toHaveBeenLastCalledWith({ theme: "a" });
    expect(show.mock.calls.filter(([shown]) => shown?.theme === "a")).toHaveLength(1);
    page();
    expect(show).toHaveBeenLastCalledWith(undefined);
  });

  it("names the themes it offers, and reads back only those", () => {
    const { state } = make({ theme: "c" });
    expect(state.themes).toEqual(["a", "b"]);
    expect(state.chosen().theme).toBe("a");
  });
});

describe("the system's more contrast", () => {
  const base = { defaultTheme: "a" as const, contrastTheme: "b" as const };
  it("shows the high-contrast theme in place of the default the person never changed", () => {
    expect(shownTheme("a", { ...base, chose: false, moreContrast: true })).toBe("b");
  });
  it("leaves a theme the person chose, one they preview, or a system without the wish", () => {
    expect(shownTheme("a", { ...base, chose: true, moreContrast: true })).toBe("a");
    expect(shownTheme<"a" | "b" | "c">("c", { ...base, chose: false, moreContrast: true })).toBe(
      "c",
    );
    expect(shownTheme("a", { ...base, chose: false, moreContrast: false })).toBe("a");
    expect(shownTheme("a", { defaultTheme: "a", chose: false, moreContrast: true })).toBe("a");
  });
});
