/**
 * A phone's tap on a library entry opens it, as a double click does with a mouse: touch has no
 * double click (React Aria's lists with `selectionBehavior: "replace"` act on a tap).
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

const names = Array.from({ length: 3 }, (_, index) => `Example ${String(index + 1)}`);
const resources: Resource[] = names.map((name) => ({
  key: name,
  name,
  location: "assets",
  folder: "Examples",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };
const inside: ExplorerPlace = { kind: "folder", location: "assets", folder: "Examples" };

/**
 * The explorer in a panel 320 px wide, composed as milundo-composer's AssetLibrary composes it
 * around its own model: a tree at the top of Assets, Examples unfolded.
 */
function mount(
  view: "tree" | "grid" | "list",
  onOpen: (resource: Resource) => void,
): { host: HTMLElement; model: ExplorerModel } {
  const model = createExplorerModel({
    start: view === "tree" ? top : inside,
    resume: {
      place: view === "tree" ? top : inside,
      view,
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
          onOpen={onOpen}
          start={view === "tree" ? top : inside}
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

const tap = (element: HTMLElement) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  const at = { clientX: left + width / 2, clientY: top + height / 2 };
  const touch = {
    bubbles: true,
    cancelable: true,
    pointerId: 7,
    pointerType: "touch",
    isPrimary: true,
    width: 10,
    height: 10,
    pressure: 0.5,
    ...at,
  };
  element.dispatchEvent(new PointerEvent("pointerdown", touch));
  element.dispatchEvent(new PointerEvent("pointerup", { ...touch, pressure: 0 }));
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, ...at }),
  );
};

for (const view of ["tree", "grid", "list"] as const)
  it(`opens an entry of the ${view} on a tap`, async () => {
    const opened: string[] = [];
    const { host } = mount(view, (resource) => opened.push(resource.name));
    await until(() => host.querySelector('[data-key="Example 2"]') !== null, "the entries");
    await frame();
    tap(host.querySelector<HTMLElement>('[data-key="Example 2"]')!);
    await frame();
    expect(opened).toEqual(["Example 2"]);
  });
