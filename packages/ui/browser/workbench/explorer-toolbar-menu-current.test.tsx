/**
 * The toolbar's ⋯ acts on what is chosen: opening it changes neither the current resource nor where
 * the focus goes back to.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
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

const resources: Resource[] = ["oak one", "oak two", "pine"].map((name) => ({
  key: name.replace(" ", "-"),
  name,
  location: "assets",
  folder: "",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };
const items = () => document.querySelectorAll('[role="menuitem"]').length;

/** The explorer with its toolbar's ⋯, all three resources chosen by hand: the first, then Shift to the last. */
const shown = async () => {
  const model = createExplorerModel({ start: top });
  await page.viewport(1000, 600);
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:700px;height:500px;display:flex";
  document.body.append(host);
  const root = createRoot(host);
  const onChoose = vi.fn();
  flushSync(() =>
    root.render(
      <StrictMode>
        <Explorer.Root
          model={model}
          fill
          view="list"
          places={false}
          resources={resources}
          locations={[{ id: "assets", label: "Assets" }]}
          shelf={{ favorites: [], recent: [] }}
          onToggleFavorite={() => {}}
          onOpen={() => {}}
          onChoose={(resource) => onChoose(resource?.key)}
          selectionMode="multiple"
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Actions />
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
  const row = (key: string) => host.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  const toolbarDots = () =>
    host.querySelector<HTMLElement>('button[aria-label="Selection actions"]')!;
  await until(() => row("pine") !== null, "the rows");
  await userEvent.click(row("oak-one"));
  await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
  const selection = () => [...model.snapshot().selection].sort();
  await until(() => selection().length === 3, "all three chosen");
  return { model, row, toolbarDots, selection, onChoose };
};

it("keeps the current resource as the toolbar's menu opens on several", async () => {
  const { model, toolbarDots, onChoose } = await shown();
  const current = model.snapshot().chosen;
  expect(current).toBe("pine");
  onChoose.mockClear();
  await userEvent.click(toolbarDots());
  await until(() => items() > 0, "the menu");
  expect.soft(onChoose.mock.calls).toEqual([]);
  expect.soft(model.snapshot().chosen).toBe(current);
});

it("gives the focus back to the toolbar's button on Escape", async () => {
  const { toolbarDots } = await shown();
  toolbarDots().focus();
  expect(document.activeElement).toBe(toolbarDots());
  await userEvent.keyboard("{Enter}");
  await until(() => items() > 0, "the menu");
  await userEvent.keyboard("{Escape}");
  await until(() => items() === 0, "it closed");
  await until(() => document.activeElement !== document.body, "the focus given back");
  // Two frames: the focus is given back in one.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const focused = document.activeElement!;
  expect(focused.getAttribute("aria-label") ?? focused.getAttribute("data-key")).toBe(
    "Selection actions",
  );
});
