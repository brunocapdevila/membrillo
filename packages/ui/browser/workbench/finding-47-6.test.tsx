import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import {
  createExplorerModel,
  Explorer,
  type ExplorerPlace,
  type ExplorerSession,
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
    if (performance.now() - start > timeout) throw new Error(`timed out: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const count = 1000;
const nameOf = (index: number) => `Leaf ${String(index).padStart(4, "0")}`;
const resources: Resource[] = Array.from({ length: count }, (_, index) => ({
  key: nameOf(index),
  name: nameOf(index),
  location: "assets",
  folder: "Leaves",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

const shown = (
  view = "tree",
  expanded: string[] = [],
  onSessionChange?: (session: ExplorerSession) => void,
  extra: readonly Resource[] = [],
) => {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view, filter: "", expanded, scrollTop: 0 },
  });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:320px;height:500px;display:flex";
  document.body.append(host);
  const root = createRoot(host);
  const draw = (resources: readonly Resource[]) =>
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
          selectionMode="multiple"
          start={top}
          onSessionChange={onSessionChange}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Search />
            </Explorer.Toolbar>
            <Explorer.Content />
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    );
  flushSync(() => draw([...resources, ...extra]));
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const content = host.querySelector<HTMLElement>("[data-explorer-content]")!;
  const row = (key: string) =>
    content.querySelector<HTMLElement>(`[role="row"][data-key="${CSS.escape(key)}"]`);
  const field = host.querySelector<HTMLInputElement>('input[aria-label="Filter"]')!;
  /** Types as a person does, up to where React has heard it: no frame, and no task after it. */
  const type = (words: string) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, words);
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
  };
  return { model, content, row, field, type, draw };
};

it("shows results from their top though the old rows still scrolled as they were to come", async () => {
  const { content, row, type } = shown("tree", ["folder:assets/Leaves"]);
  await until(() => row(nameOf(0)) !== null, "the leaves");
  content.scrollTop = 4000;
  await until(() => row(nameOf(3)) === null, "the rows scrolled to");
  await new Promise((resolve) => setTimeout(resolve, 100));
  type("l");
  await Promise.resolve();
  // One more step of the wheel, before the results are drawn.
  content.scrollTop += 100;
  content.dispatchEvent(new Event("scroll"));
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(content.scrollTop).toBeLessThanOrEqual(100);
});
