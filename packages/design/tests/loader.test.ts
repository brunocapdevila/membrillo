import { describe, expect, it, vi } from "vite-plus/test";
import { createThemeLoader } from "../src/presets/loader.ts";

/** A root's class list, as a set. */
const rootOf = () => {
  const classes = new Set<string>();
  return {
    classes,
    classList: {
      add: (...names: string[]) => names.forEach((name) => classes.add(name)),
      remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
    },
  };
};

/** A loader whose themes arrive when told. */
function deferred() {
  const pending = new Map<string, (value: { default: string }) => void>();
  const loader = vi.fn(
    (name: string) => new Promise<{ default: string }>((resolve) => pending.set(name, resolve)),
  );
  const arrive = (name: string) => pending.get(name)!({ default: `theme-${name}` });
  return { loader, arrive };
}

describe("lazy themes", () => {
  it("names its themes, and loads each once", async () => {
    const load = vi.fn(async () => ({ default: "theme-a" }));
    const themes = createThemeLoader({ a: load, b: async () => ({ default: "theme-b" }) });
    expect(themes.names).toEqual(["a", "b"]);
    expect(await themes.load("a")).toBe("theme-a");
    expect(await themes.load("a")).toBe("theme-a");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("tries a failed load again", async () => {
    const load = vi
      .fn<() => Promise<{ default: string }>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ default: "theme-a" });
    const themes = createThemeLoader({ a: load });
    await expect(themes.load("a")).rejects.toThrow("offline");
    expect(await themes.load("a")).toBe("theme-a");
  });

  it("swaps one theme for the next on a root, and takes them all off for stock", async () => {
    const themes = createThemeLoader({
      a: async () => ({ default: "theme-a" }),
      b: async () => ({ default: "theme-b" }),
    });
    const root = rootOf();
    root.classes.add("own");
    expect(await themes.apply(root, "a")).toBe(true);
    expect([...root.classes]).toEqual(["own", "theme-a"]);
    await themes.apply(root, "b");
    expect([...root.classes]).toEqual(["own", "theme-b"]);
    await themes.apply(root, "stock");
    expect([...root.classes]).toEqual(["own"]);
  });

  it("keeps the last asked for when an earlier theme arrives late", async () => {
    const { loader, arrive } = deferred();
    const themes = createThemeLoader({ a: () => loader("a"), b: () => loader("b") });
    const root = rootOf();
    const first = themes.apply(root, "a");
    const second = themes.apply(root, "b");
    arrive("b");
    expect(await second).toBe(true);
    arrive("a");
    expect(await first).toBe(false);
    expect([...root.classes]).toEqual(["theme-b"]);
  });
});
