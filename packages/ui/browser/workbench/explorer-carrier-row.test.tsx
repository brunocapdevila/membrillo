/**
 * In the tree, a resource that carries others stands where every row does: its picture is the
 * button that shows them, in the place a plain row's picture has, with no chevron before it.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import {
  createExplorerModel,
  Explorer,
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

const resources: Resource[] = [
  { key: "forest", name: "forest", location: "assets", folder: "", kind: "Scene" },
  {
    key: "forest#light",
    name: "forest light",
    location: "assets",
    folder: "",
    kind: "Baked light",
    within: "forest",
  },
  { key: "desert", name: "desert", location: "assets", folder: "", kind: "Scene" },
];
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

it("draws a carrier's picture where a plain row's is, and unfolds by it", async () => {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view: "tree", filter: "", expanded: [], scrollTop: 0 },
  });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:480px;height:500px;display:flex";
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
  await until(() => host.querySelector('[data-key="desert"]') !== null, "the rows");
  await frame();
  const pictureOf = (key: string) =>
    host.querySelector(`[data-key="${key}"] [class*="treeThumb"]`)!.getBoundingClientRect();
  const unfold = host.querySelector<HTMLElement>('[aria-label^="Show what forest carries"]')!;
  expect(unfold).not.toBeNull();
  // The same place as the row that carries nothing, and the button is the picture itself.
  expect(pictureOf("forest").left).toBe(pictureOf("desert").left);
  expect(unfold.querySelector('[class*="treeThumb"]')).not.toBeNull();
  expect(host.querySelector('[data-key="forest#light"]')).toBeNull();
  unfold.click();
  await until(() => host.querySelector('[data-key="forest#light"]') !== null, "what it carries");
  expect(host.querySelector('[aria-label^="Hide what forest carries"]')).not.toBeNull();
});
