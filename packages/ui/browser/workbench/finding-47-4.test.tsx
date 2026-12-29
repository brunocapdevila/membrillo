/**
 * Finding 47-4: a list of rows taller than a plain one's, left scrolled and opened again, comes
 * back to the entries it was left at, and keeps its place.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import {
  createExplorerModel,
  type ExplorerSession,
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
    if (performance.now() - start > timeout) throw new Error(`timed out: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const resources: Resource[] = Array.from({ length: 200 }, (_, index) => ({
  key: `Leaf ${String(index).padStart(3, "0")}`,
  name: `Leaf ${String(index).padStart(3, "0")}`,
  location: "assets",
  folder: "",
  description: "A leaf of the tree in the garden",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

function open(resume: ExplorerSession) {
  const model = createExplorerModel({ start: top, resume });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:700px;height:500px;display:flex";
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
            <Explorer.Content />
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    ),
  );
  const close = () => {
    root.unmount();
    host.remove();
  };
  cleanup = close;
  const content = host.querySelector<HTMLElement>("[data-explorer-content]")!;
  const rows = () => [...content.querySelectorAll<HTMLElement>('[role="row"][data-key]')];
  const firstInSight = () =>
    rows().find((row) => row.getBoundingClientRect().bottom > content.getBoundingClientRect().top)
      ?.dataset.key;
  return { model, content, rows, firstInSight, close };
}
const rest = () => new Promise((resolve) => setTimeout(resolve, 300));

it.each([3000, 5600])("comes back to the entries at %i px", async (left) => {
  await page.viewport(1200, 700);
  const first = open({ place: top, view: "list", filter: "", expanded: [], scrollTop: 0 });
  await until(() => first.rows().length > 3, "the rows");
  await rest();
  expect(first.rows()[1]!.getBoundingClientRect().height).toBeGreaterThan(30);
  first.content.scrollTop = left;
  await rest();
  const session = first.model.snapshot();
  const at = Number(first.firstInSight()!.slice(5));
  expect(session.scrollTop).toBeCloseTo(left, -1);
  first.close();

  const again = open(session);
  await until(() => again.rows().length > 3, "the rows again");
  await rest();
  expect(again.model.snapshot().scrollTop).toBeCloseTo(session.scrollTop, 0);
  expect(Math.abs(Number(again.firstInSight()!.slice(5)) - at)).toBeLessThanOrEqual(1);
});
