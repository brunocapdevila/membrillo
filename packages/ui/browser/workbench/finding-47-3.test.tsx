/** PR 47, finding 3: a narrow list scrolled sideways to its end shows its last column. */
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

const resources: Resource[] = Array.from({ length: 200 }, (_, index) => ({
  key: nameOf(index),
  name: nameOf(index),
  kind: index % 2 ? "Material" : "Scene",
  modified: Date.UTC(2026, 5, 15, 12),
  location: "assets",
  folder: "Leaves",
}));

it.each([
  { grouped: false, side: "left" },
  { grouped: true, side: "left" },
  { grouped: false, side: "right" },
  { grouped: true, side: "right" },
])("shows the dates at the end, grouped: $grouped, docked $side", async ({ grouped, side }) => {
  const { model, content, inSight } = mount({
    resources,
    grouped,
    style: `${side}:0;width:320px`,
  });
  flushSync(() => model.filter("l"));
  await until(() => inSight().length > 5, "the ones found");
  content.scrollLeft = content.scrollWidth;
  await settle();
  const box = content.getBoundingClientRect();
  const seen = inSight().filter((row) => row.dataset.key!.startsWith("Leaf"));
  expect(seen.length).toBeGreaterThan(5);
  const dated = seen.filter((row) =>
    [...row.querySelectorAll('[role="gridcell"]')].some((cell) => {
      const at = cell.getBoundingClientRect();
      return (
        cell.textContent!.includes("2026") &&
        cell.querySelector("button") &&
        at.left < box.right &&
        at.right > box.left
      );
    }),
  );
  expect(dated.length).toBe(seen.length);
});
