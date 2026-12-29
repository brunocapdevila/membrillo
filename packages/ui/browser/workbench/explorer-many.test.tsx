/**
 * An explorer of a thousand: a filter that finds them all draws those in sight, not each of them
 * (Genome Studio's library held the page for two seconds at a filter's first letter), and the ones
 * not drawn are still there to be reached: by the keys, by a choice made elsewhere, by scrolling.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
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
const last = nameOf(count - 1);
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

const shown = (view: string) => {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view, filter: "", expanded: [], scrollTop: 0 },
  });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:320px;height:500px;display:flex";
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
          selectionMode="multiple"
          start={top}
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
  const row = (key: string) =>
    content.querySelector<HTMLElement>(`[role="row"][data-key="${CSS.escape(key)}"]`);
  const drawn = () => content.querySelectorAll('[role="row"][data-key]').length;
  const inSight = (key: string) => {
    const at = row(key)?.getBoundingClientRect();
    const box = content.getBoundingClientRect();
    return !!at && at.height > 0 && at.top >= box.top - 1 && at.bottom <= box.bottom + 1;
  };
  return { model, host, content, row, drawn, inSight };
};

describe.each(["tree", "list", "grid"])("a thousand found, as a %s", (view) => {
  it("draws those in sight, with room for the others", async () => {
    const { model, content, row, drawn } = shown(view);
    model.filter("l");
    await until(() => row(nameOf(3)) !== null, "the first ones found");
    expect(drawn()).toBeLessThan(150);
    expect(content.scrollHeight).toBeGreaterThan(5000);
  });

  it("draws the ones scrolled to", async () => {
    const { model, content, row, inSight } = shown(view);
    model.filter("l");
    await until(() => row(nameOf(3)) !== null, "the first ones found");
    await until(() => {
      content.scrollTop = content.scrollHeight;
      return inSight(last);
    }, "the last, at the bottom");
    expect(row(nameOf(3))).toBeNull();
  });

  it("goes to the last by the End key", async () => {
    const { model, row, inSight } = shown(view);
    model.filter("l");
    await until(() => row(nameOf(3)) !== null, "the first ones found");
    // The row itself: from a list's cell, as a click leaves it, End is the row's last cell.
    row(nameOf(3))!.focus();
    await userEvent.keyboard("{End}");
    await until(() => inSight(last), "the last in sight");
    expect(row(last)!.contains(document.activeElement)).toBe(true);
  });

  it("brings one chosen elsewhere into sight, far down", async () => {
    const { model, row, inSight } = shown(view);
    model.filter("l");
    await until(() => row(nameOf(3)) !== null, "the first ones found");
    flushSync(() => model.choose(nameOf(700)));
    await until(() => inSight(nameOf(700)), "the chosen one in sight");
    expect(row(nameOf(700))!.getAttribute("aria-selected")).toBe("true");
  });

  it("shows the chosen one where it is once the filter is cleared", async () => {
    const { model, row, inSight } = shown(view);
    model.filter("0700");
    await until(() => row(nameOf(700)) !== null, "the one found");
    await userEvent.click(row(nameOf(700))!);
    model.filter("");
    await until(() => inSight(nameOf(700)), "the chosen one in sight");
  });
});
