/**
 * What a filter hides of a selection stays chosen, shown again once nothing filters: opening a menu
 * meanwhile, and choosing nothing in it, does not unchoose it.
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

it.each(["nothing", "a row's dots", "the toolbar's dots", "a right-click"])(
  "keeps what the filter hides chosen, by opening %s",
  async (by) => {
    const { model, row, toolbarDots, selection } = await shown();
    model.filter("oak");
    await until(() => row("pine") === null, "the filter");
    expect(selection()).toEqual(["oak-one", "oak-two", "pine"]);
    if (by !== "nothing") {
      if (by === "a right-click") await userEvent.click(row("oak-two"), { button: "right" });
      else if (by === "the toolbar's dots") await userEvent.click(toolbarDots());
      else {
        await userEvent.hover(row("oak-two"));
        await userEvent.click(row("oak-two").querySelector('button[aria-label^="Actions for"]')!);
      }
      await until(() => items() > 0, "the menu");
      await userEvent.keyboard("{Escape}");
      await until(() => items() === 0, "it closed");
    }
    model.filter("");
    await until(() => row("pine") !== null, "the filter cleared");
    expect(selection()).toEqual(["oak-one", "oak-two", "pine"]);
    expect(row("pine").getAttribute("aria-selected")).toBe("true");
  },
);
