/** PR 47, finding 2: another folder gone to by key opens at its first entry, at the top. */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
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

const resources: Resource[] = ["", "Leaves"].flatMap((folder) =>
  Array.from({ length: 500 }, (_, index) => ({
    key: `${folder || "Top"} ${nameOf(index)}`,
    name: nameOf(index),
    location: "assets",
    folder,
  })),
);
const inLeaves: ExplorerPlace = { kind: "folder", location: "assets", folder: "Leaves" };
const focused = () => {
  const at = document.activeElement;
  return at?.getAttribute("data-key") ?? at?.getAttribute("role") ?? at?.tagName;
};
const keys = [
  { name: "Cmd+Up", press: "{Meta>}{ArrowUp}{/Meta}" },
  { name: "Cmd+[", press: "{Meta>}[[{/Meta}" },
];

/** A row clicked far down in Leaves, then the key that goes to the folder above it. */
async function leave(view: string, press: string) {
  const shown = mount({ resources, session: { view } });
  const { model, content, rows, inSight } = shown;
  await until(() => rows().length > 5, "the top");
  flushSync(() => model.update({ travels: go(model.snapshot().travels, inLeaves) }));
  await until(() => rows()[0]?.dataset.key?.startsWith("Leaves") === true, "the folder");
  content.scrollTop = 4000;
  await settle();
  expect(content.scrollTop).toBeGreaterThan(3000);
  await userEvent.click(inSight()[3]!);
  await userEvent.keyboard(press);
  await settle();
  expect(rows().some((row) => row.dataset.key!.startsWith("Top"))).toBe(true);
  expect(model.snapshot().chosen).toBeUndefined();
  return shown;
}

it.each(keys)("$name in a list: the first entry focused, at the top", async ({ press }) => {
  const { content } = await leave("list", press);
  expect({ focused: focused(), scrollTop: content.scrollTop }).toEqual({
    focused: "folder:assets/Leaves",
    scrollTop: 0,
  });
});

it.each(keys)("$name in a grid: at the top", async ({ press }) => {
  const { content } = await leave("grid", press);
  expect(content.scrollTop).toBe(0);
});
