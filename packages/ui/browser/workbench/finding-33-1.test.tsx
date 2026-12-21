/**
 * Finding 33-1: a consumer that loads the explorer's stylesheet before the toolbar's (here, by
 * importing it first) still gets the narrow bar with the views as a menu only: the segment hidden.
 */
import "@membrillo/design/styles/workbench-explorer";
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

const resources: Resource[] = ["Forest", "Yard"].map((name) => ({
  key: name,
  name,
  location: "assets",
  folder: "Examples/Worlds",
}));
const worlds: ExplorerPlace = { kind: "folder", location: "assets", folder: "Examples/Worlds" };

it("narrow, hides the views' segment whatever order the stylesheets load in", async () => {
  const model = createExplorerModel({ start: worlds });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:320px;height:500px;display:flex";
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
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
      </Explorer.Root>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  await until(() => host.querySelector('button[aria-label="View"]') !== null, "the bar");
  const menu = host.querySelector('button[aria-label="View"]') as HTMLElement;
  const segment = host.querySelector('[aria-label="View"]:not(button)') as HTMLElement;
  expect(menu.getBoundingClientRect().width).toBeGreaterThan(0);
  expect(getComputedStyle(segment).display).toBe("none");
});
