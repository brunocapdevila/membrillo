/** PR 47, finding 1: each view is laid out by its own layout after a change of view. */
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
import { go } from "../../src/workbench/explorer.ts";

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
const settle = () => new Promise((resolve) => setTimeout(resolve, 400));
const nameOf = (index: number) => `Leaf ${String(index).padStart(4, "0")}`;
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

function mount({
  resources,
  session = {},
  style = "left:0;width:320px",
  favorites = [],
  onSessionChange,
  ...options
}: {
  resources: Resource[];
  session?: Partial<ExplorerSession>;
  style?: string;
  favorites?: string[];
  onSessionChange?: (session: ExplorerSession) => void;
  searchEverywhere?: boolean;
  grouped?: boolean;
}) {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view: "list", filter: "", expanded: [], scrollTop: 0, ...session },
  });
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;top:0;height:500px;display:flex;${style}`;
  document.body.append(host);
  const errors: string[] = [];
  const root = createRoot(host, { onUncaughtError: (error) => errors.push(String(error)) });
  flushSync(() =>
    root.render(
      <StrictMode>
        <Explorer.Root
          model={model}
          fill
          places={false}
          resources={resources}
          locations={[{ id: "assets", label: "Assets" }]}
          shelf={{ favorites, recent: [] }}
          onToggleFavorite={() => {}}
          onOpen={() => {}}
          start={top}
          onSessionChange={onSessionChange}
          {...options}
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
  const content = host.querySelector<HTMLElement>("[data-explorer-content]")!;
  const rows = () => [...content.querySelectorAll<HTMLElement>('[role="row"][data-key]')];
  const inSight = () => {
    const box = content.getBoundingClientRect();
    return rows().filter((row) => {
      const at = row.getBoundingClientRect();
      return at.top >= box.top - 1 && at.bottom <= box.bottom + 1;
    });
  };
  return { model, host, content, rows, inSight, errors };
}

const resources: Resource[] = Array.from({ length: 40 }, (_, index) => ({
  key: nameOf(index),
  name: nameOf(index),
  location: "assets",
  folder: "",
}));
const all = resources.map((resource) => resource.key);
const lefts = (rows: HTMLElement[]) =>
  new Set(rows.map((row) => Math.round(row.getBoundingClientRect().left))).size;

it("searches everywhere from the tree: the tree becomes a list", async () => {
  const { model, rows, errors } = mount({
    resources,
    session: { view: "tree" },
    searchEverywhere: true,
  });
  await until(() => rows().length > 5, "the tree");
  flushSync(() => model.filter("l"));
  await settle();
  expect(errors).toEqual([]);
  expect(rows().length).toBeGreaterThan(5);
});

it("goes from the tree to Favorites: tiles stand side by side", async () => {
  const { model, rows, errors } = mount({ resources, session: { view: "tree" }, favorites: all });
  await until(() => rows().length > 5, "the tree");
  flushSync(() => model.update({ travels: go(model.snapshot().travels, { kind: "favorites" }) }));
  await settle();
  expect(errors).toEqual([]);
  expect(rows().length).toBeGreaterThan(5);
  expect(lefts(rows())).toBeGreaterThan(1);
});

it("goes from Favorites to a folder: the tree's rows are one under the other", async () => {
  const { model, rows, errors } = mount({
    resources,
    session: { view: "tree", place: { kind: "favorites" } },
    favorites: all,
  });
  await until(() => rows().length > 5, "the tiles");
  expect(lefts(rows())).toBeGreaterThan(1);
  flushSync(() => model.update({ travels: go(model.snapshot().travels, top) }));
  await settle();
  expect(errors).toEqual([]);
  expect(rows().length).toBeGreaterThan(5);
  expect(lefts(rows())).toBe(1);
});
