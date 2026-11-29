// @vitest-environment happy-dom
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { appearanceHead } from "../src/appearance/head.ts";
import { appearancePage } from "../src/vite.ts";

const config = { storageKey: "app.look", defaults: { theme: "stock", mode: "system" as const } };
/** The head's script run as the page runs it, before anything else. */
const paint = (head: string) => {
  const script = /<script>([\s\S]*)<\/script>/.exec(head)![1]!;
  document.documentElement.style.removeProperty("color-scheme");
  runInNewContext(script, { localStorage, document, JSON });
  return document.documentElement.style.colorScheme;
};

afterEach(() => localStorage.clear());

describe("a page's appearance head", () => {
  it("says the default mode as the page's colour scheme", () => {
    expect(appearanceHead(config)).toContain('<meta name="color-scheme" content="light dark" />');
    expect(appearanceHead({ ...config, defaults: { theme: "stock", mode: "dark" } })).toContain(
      'content="dark"',
    );
  });
  it("paints the stored mode before the first frame, and nothing when none is", () => {
    expect(paint(appearanceHead(config))).toBe("");
    localStorage.setItem("app.look", JSON.stringify({ theme: "stock", mode: "light" }));
    expect(paint(appearanceHead(config))).toBe("light");
    localStorage.setItem("app.look", JSON.stringify({ mode: "system" }));
    expect(paint(appearanceHead(config))).toBe("light dark");
    localStorage.setItem("app.look", "not json");
    expect(paint(appearanceHead(config))).toBe("");
  });
  it("reads an older key when nothing newer is stored", () => {
    const head = appearanceHead({ ...config, earlierModeKey: "app.theme" });
    localStorage.setItem("app.theme", "light");
    expect(paint(head)).toBe("light");
    localStorage.setItem("app.look", JSON.stringify({ mode: "dark" }));
    expect(paint(head)).toBe("dark");
  });
  it("goes into the page's head through the Vite plugin", () => {
    const page = appearancePage(config).transformIndexHtml(
      "<html><head><title>a</title></head></html>",
    );
    expect(page).toMatch(/<title>a<\/title><meta name="color-scheme"[\s\S]*<\/script>\n<\/head>/);
  });
});
