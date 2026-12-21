/**
 * The explorer measures itself, not the window: in a panel 320 px wide its bar is the filter and
 * the views as a menu, the path on the row under them; 1000 px wide it is one row, the views a
 * segment. The views' menu changes the view as the segment does.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import {
  createExplorerModel,
  Explorer,
  type ExplorerModel,
  type ExplorerPlace,
  type Resource,
} from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

async function until(check: () => boolean, what: string, timeout = 5000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error(`timed out ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const resources: Resource[] = ["Forest", "Yard"].map((name) => ({
  key: name,
  name,
  location: "assets",
  folder: "Examples/Worlds",
}));
const worlds: ExplorerPlace = { kind: "folder", location: "assets", folder: "Examples/Worlds" };

/** The explorer as milundo-composer's AssetLibrary composes it, in a panel `width` wide. */
function mount(width: number): { host: HTMLElement; model: ExplorerModel } {
  const model = createExplorerModel({ start: worlds });
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:500px;display:flex`;
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <StrictMode>
        <Explorer.Root
          model={model}
          fill
          places={false}
          resources={resources}
          locations={[{ id: "assets", label: "Assets" }]}
          shelf={{ favorites: [], recent: [] }}
          onToggleFavorite={() => {}}
          onOpen={() => {}}
          start={worlds}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Navigation />
              <Explorer.Breadcrumbs />
              <Explorer.Search />
              <Explorer.ViewPicker />
            </Explorer.Toolbar>
            <Explorer.Content />
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return { host, model };
}

const box = (element: Element | null) => {
  if (!element) throw new Error("missing");
  return element.getBoundingClientRect();
};
const shown = (element: Element | null) => element !== null && box(element).width > 0;
const parts = (host: HTMLElement) => ({
  filter: host.querySelector('input[aria-label="Filter"]'),
  path: host.querySelector('nav[aria-label="Path"]'),
  back: host.querySelector('button[aria-label="Back"]'),
  segment: host.querySelector('[aria-label="View"]:not(button)'),
  menu: host.querySelector('button[aria-label="View"]'),
});

it("narrow, puts the filter and the views' menu on a row above the path", async () => {
  const { host } = mount(320);
  await until(() => host.querySelector('nav[aria-label="Path"]') !== null, "the bar");
  const { filter, path, back, segment, menu } = parts(host);
  expect(shown(menu)).toBe(true);
  expect(shown(segment)).toBe(false);
  expect(box(filter).bottom).toBeLessThanOrEqual(box(path).top);
  expect(box(filter).bottom).toBeLessThanOrEqual(box(back).top);
  // The filter takes the row but the menu: more than half the bar.
  expect(box(filter).width).toBeGreaterThan(160);
  expect(Math.abs(box(menu).top - box(filter).top)).toBeLessThan(box(filter).height);
});

it("wide, keeps one row with the views as a segment", async () => {
  // A wide window too: under 40rem the window's own rules wrap the bar as before.
  await page.viewport(1200, 800);
  const { host } = mount(1000);
  await until(() => host.querySelector('nav[aria-label="Path"]') !== null, "the bar");
  const { filter, path, segment, menu } = parts(host);
  expect(shown(menu)).toBe(false);
  expect(shown(segment)).toBe(true);
  expect(box(filter).top).toBeLessThan(box(path).bottom);
  expect(box(filter).left).toBeGreaterThan(box(path).left);
});

it("changes the view from the views' menu", async () => {
  const { host, model } = mount(320);
  await until(() => parts(host).menu !== null, "the menu");
  (parts(host).menu as HTMLElement).click();
  await until(() => document.querySelector('[role="menu"][aria-label="View"]') !== null, "open");
  const list = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find((item) =>
    item.textContent?.includes("List"),
  );
  list?.click();
  await until(() => model.snapshot().view === "list", "the list view");
});
