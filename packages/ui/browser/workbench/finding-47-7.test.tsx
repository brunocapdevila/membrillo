import { StrictMode, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import {
  createExplorerModel,
  Explorer,
  type ExplorerPlace,
  type ExplorerSession,
  useExplorer,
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

let explorer: ReturnType<typeof useExplorer>;
function Grab() {
  const value = useExplorer();
  useLayoutEffect(() => {
    explorer = value;
  });
  return null;
}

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
          <Grab />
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

it("goes elsewhere with the words cleared: no session of the new place with the old words", async () => {
  const sessions: ExplorerSession[] = [];
  const { model, row, type } = shown("tree", [], (session) => sessions.push(session));
  type("0700");
  await until(() => row(nameOf(700)) !== null && row(nameOf(0)) === null, "the one found");
  sessions.length = 0;
  explorer.goTo({ kind: "folder", location: "assets", folder: "Leaves" });
  await until(() => row(nameOf(0)) !== null, "the folder's own");
  expect(model.snapshot().filter).toBe("");
  expect(
    sessions
      .filter(({ place }) => place.kind === "folder" && place.folder === "Leaves")
      .map(({ filter }) => filter)
      .filter((filter) => filter !== ""),
  ).toEqual([]);
});

it("gives the focus to the first row of the folder gone into, not to the first the old words found", async () => {
  const { content, row, type } = shown();
  type("0700");
  await until(() => row(nameOf(700)) !== null && row(nameOf(0)) === null, "the one found");
  const folder = row("folder:assets/Leaves")!;
  folder.focus();
  expect(content.contains(document.activeElement)).toBe(true);
  explorer.goTo({ kind: "folder", location: "assets", folder: "Leaves" });
  await until(() => row(nameOf(0)) !== null, "the folder's own");
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(document.activeElement?.getAttribute("data-key")).toBe(nameOf(0));
});
