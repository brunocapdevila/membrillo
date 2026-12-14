/**
 * The explorer's entries scrolled under its bar, as a narrow dock panel shows
 * them (melidrome studio's Library): the bar wrapped, its filter on a line of
 * its own, a tree of one folder taller than the panel. A row cut at the top
 * is cut along a line people can see, and a row chosen from outside (the
 * editor's active asset) is never left half under the bar.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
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
const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

const names = Array.from({ length: 30 }, (_, index) => `Example ${String(index + 1)}`);
const resources: Resource[] = names.map((name) => ({
  key: name,
  name,
  location: "assets",
  folder: "Examples",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

/**
 * The explorer in a panel 320 px wide, composed as milundo-composer's AssetLibrary composes it
 * around its own model: a tree at the top of Assets, Examples unfolded.
 */
function mount(): { host: HTMLElement; model: ExplorerModel } {
  const model = createExplorerModel({
    start: top,
    resume: {
      place: top,
      view: "tree",
      filter: "",
      expanded: ["folder:assets/Examples"],
      scrollTop: 0,
    },
  });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:320px;height:500px;display:flex";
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
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Navigation />
              <Explorer.Breadcrumbs />
              <Explorer.ViewPicker />
              <Explorer.Search />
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

const parts = (host: HTMLElement) => {
  const content = host.querySelector<HTMLElement>("[data-explorer-content]")!;
  const bar = content.parentElement!.firstElementChild as HTMLElement;
  const filter = host.querySelector<HTMLElement>('input[type="search"], input')!;
  const row = (name: string) =>
    content.querySelector<HTMLElement>(`[role="row"][data-key="${CSS.escape(name)}"]`)!;
  return { content, bar, filter, row };
};

it("draws the bar's edge once the entries are scrolled under it, so a cut row is cut along it", async () => {
  const { host } = mount();
  const { content, bar, filter } = parts(host);
  await until(() => content.querySelectorAll('[role="row"]').length > 20, "the tree's rows");
  expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
  // At rest nothing is cut, and the stock theme draws no line under the bar.
  const edge = () => getComputedStyle(bar).backgroundImage;
  expect(edge()).toBe("none");

  // Scrolled by half a row: the first row is cut, at the entries' top, never above the filter.
  content.scrollTop = 12;
  await frame();
  await frame();
  const first = content.querySelector<HTMLElement>('[role="row"]')!;
  const contentTop = content.getBoundingClientRect().top;
  expect(contentTop).toBeGreaterThanOrEqual(filter.getBoundingClientRect().bottom);
  expect(first.getBoundingClientRect().top).toBeLessThan(contentTop);
  // And that cut has a line to be along: the bar's bottom edge, drawn.
  expect(edge()).toContain("gradient");
  expect(bar.getBoundingClientRect().bottom).toBeCloseTo(contentTop, 0);

  // Back at the top, the line goes again.
  content.scrollTop = 0;
  await frame();
  await frame();
  expect(edge()).toBe("none");
});

it("scrolls a row chosen from outside into sight when the bar hides half of it", async () => {
  const { host, model } = mount();
  const { content, row } = parts(host);
  await until(() => row("Example 3") !== null, "the tree's rows");
  // The third row half under the bar, as a scroll left it.
  const third = row("Example 3");
  content.scrollTop =
    third.getBoundingClientRect().top -
    content.getBoundingClientRect().top +
    content.scrollTop +
    third.getBoundingClientRect().height / 2;
  await frame();
  expect(third.getBoundingClientRect().top).toBeLessThan(content.getBoundingClientRect().top);

  // The editor's active asset, chosen in the explorer (milundo-composer's AssetLibrary does so).
  flushSync(() => model.choose("Example 3"));
  await until(() => row("Example 3").getAttribute("aria-selected") === "true", "the row chosen");
  await frame();
  await frame();
  expect(row("Example 3").getBoundingClientRect().top).toBeGreaterThanOrEqual(
    content.getBoundingClientRect().top - 0.5,
  );
});

it("leaves the scroll where it is when the row chosen from outside is the one chosen already", async () => {
  const { host, model } = mount();
  const { content, row } = parts(host);
  await until(() => row("Example 3") !== null, "the tree's rows");
  flushSync(() => model.choose("Example 3"));
  await until(() => row("Example 3").getAttribute("aria-selected") === "true", "the row chosen");
  // Scrolled away by hand, the chosen row out of sight (as a reload restores it, or a scroll left it).
  content.scrollTop = 400;
  await frame();
  const left = content.scrollTop;
  expect(left).toBeGreaterThan(0);
  // The host says the same choice again (AssetLibrary on mount, or its tab focused again).
  flushSync(() => model.choose("Example 3"));
  await frame();
  await frame();
  expect(content.scrollTop).toBe(left);
});
