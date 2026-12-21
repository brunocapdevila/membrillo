/**
 * In the tree with a filter typed, a carried resource the filter finds is seen: listed as any (the
 * explorer's doc), not hidden under a carrier whose chevron could not unfold it.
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

it("shows a carried resource the filter finds in the tree, listed as any", async () => {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view: "tree", filter: "forest", expanded: [], scrollTop: 0 },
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
  await until(() => host.querySelector('[data-key="forest"]') !== null, "the carrier");
  await frame();
  // The filter is on: desert is not listed.
  expect(host.querySelector('[data-key="desert"]')).toBeNull();
  // Listed as any: no chevron to press, the light there at once.
  expect(host.querySelector('[aria-label^="Show what forest carries"]')).toBeNull();
  expect(host.querySelector('[data-key="forest#light"]')).not.toBeNull();
});
