/** PR 47, finding 5: a tree whose rows are not 22 px keeps their measured height for those not drawn. */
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

const count = 1000;
const resources: Resource[] = Array.from({ length: count }, (_, index) => ({
  key: nameOf(index),
  name: nameOf(index),
  location: "assets",
  folder: "",
}));
afterEach(() => {
  document.documentElement.style.fontSize = "";
});

// 16 px is the control: the rows are the 22 px estimated.
it.each([16, 20, 24])("at a root font of %i px, is as tall as its rows", async (font) => {
  document.documentElement.style.fontSize = `${font}px`;
  const { model, content, rows, inSight } = mount({ resources, session: { view: "tree" } });
  await until(() => rows().length > 5, "the tree");
  await settle();
  const height = rows()[3]!.getBoundingClientRect().height;
  const heights = [content.scrollHeight / (count * height)];
  // Relaid out: scrolled, then filtered.
  content.scrollTop = 300;
  await settle();
  heights.push(content.scrollHeight / (count * height));
  flushSync(() => model.filter("l"));
  await settle();
  heights.push(content.scrollHeight / (count * height));
  console.log(
    `font ${font}: row ${height} px, drawn height over true height ${heights.join(", ")}`,
  );
  for (const ratio of heights) expect(ratio).toBeCloseTo(1, 1);
  // Half way down is the middle entry.
  content.scrollTop = 500 * height;
  await settle();
  const first = Number(inSight()[0]!.dataset.key!.slice(5));
  expect(Math.abs(first - 500)).toBeLessThan(5);
});

it.each([16, 20, 24])("at a root font of %i px, shows one chosen far down", async (font) => {
  document.documentElement.style.fontSize = `${font}px`;
  const { model, rows, inSight } = mount({ resources, session: { view: "tree" } });
  await until(() => rows().length > 5, "the tree");
  await settle();
  flushSync(() => model.choose(nameOf(900)));
  await settle();
  expect(inSight().map((row) => row.dataset.key)).toContain(nameOf(900));
});
