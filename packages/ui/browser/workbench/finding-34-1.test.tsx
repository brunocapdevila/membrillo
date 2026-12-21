/**
 * Finding 34-1: in a custom (registered) explorer view, Delete acts only on what the filter
 * leaves shown, as in the built-in views: a resource the filter hides is never deleted.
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
  useExplorer,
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

const resources: Resource[] = ["Alpha", "Beta"].map((name) => ({
  key: name,
  name,
  location: "assets",
  folder: "",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

/** A custom view: the entries it is given, each a focusable row. */
function Mine() {
  const { entries } = useExplorer();
  return (
    <div>
      {entries.map((entry) =>
        entry.kind === "resource" ? (
          <div key={entry.resource.key} data-key={entry.resource.key} tabIndex={0}>
            {entry.resource.name}
          </div>
        ) : null,
      )}
    </div>
  );
}

it("Delete in a custom view leaves alone a chosen resource the filter hides", async () => {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view: "mine", filter: "", expanded: [], scrollTop: 0 },
  });
  const deleted: string[][] = [];
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:320px;height:400px;display:flex";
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
          onDeleteMany={(items) => deleted.push(items.map((item) => item.key))}
          selectionMode="multiple"
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Search />
            </Explorer.Toolbar>
            <Explorer.Content>
              <Explorer.View id="mine" label="Mine">
                <Mine />
              </Explorer.View>
            </Explorer.Content>
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };

  await until(() => host.querySelector('[data-key="Alpha"]') !== null, "the entries");
  // Both chosen, Beta last.
  model.update({ chosen: "Beta", selection: ["Alpha", "Beta"] });
  await frame();
  // The filter leaves Beta only.
  model.filter("Beta");
  await until(() => host.querySelector('[data-key="Alpha"]') === null, "Alpha hidden");
  expect(host.querySelector('[data-key="Beta"]')).not.toBeNull();
  expect(model.snapshot().selection).toEqual(["Alpha", "Beta"]);

  const beta = host.querySelector<HTMLElement>('[data-key="Beta"]')!;
  beta.focus();
  beta.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
  await frame();

  expect(deleted).toEqual([["Beta"]]);
});
