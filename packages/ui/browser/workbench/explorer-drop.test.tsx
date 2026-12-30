/** A resource dragged by the mouse onto a folder goes in it, in every view: each places its entries its own way. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import {
  createExplorerModel,
  Explorer,
  type ExplorerPlace,
  type ExplorerView,
  type Resource,
} from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

const resources: Resource[] = [
  { key: "beat", name: "Beat", location: "assets", folder: "drums", kind: "Patch" },
  { key: "groove", name: "Groove", location: "assets", folder: "", kind: "Patch" },
];
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

/** The explorer in `view`, its place's `resources`; what was moved, and an entry of it by its key. */
async function draw(view: ExplorerView, resources: Resource[]) {
  await page.viewport(900, 700);
  const moved: string[] = [];
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view, filter: "", expanded: [], scrollTop: 0 },
  });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:600px;height:500px;display:flex";
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <Explorer.Root
        model={model}
        fill
        places={false}
        resources={resources}
        locations={[{ id: "assets", label: "Assets" }]}
        shelf={{ favorites: [], recent: [] }}
        onToggleFavorite={() => {}}
        onOpen={() => {}}
        onMove={(moving, to) => {
          moved.push(`${moving.map((one) => one.key).join()} to ${to.folder}`);
        }}
        start={top}
      >
        <Explorer.Frame>
          <Explorer.Content />
        </Explorer.Frame>
      </Explorer.Root>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const entry = (key: string) => host.querySelector<HTMLElement>(`[data-key="${key}"]`);
  return { host, moved, entry };
}

it.each([
  ["grid", "name"],
  ["grid", "middle"],
  ["list", "name"],
  ["list", "middle"],
  ["tree", "name"],
  ["tree", "middle"],
] satisfies [ExplorerView, string][])(
  "drops a resource on a folder in %s, dragged by its %s",
  async (view, by) => {
    const { moved, entry } = await draw(view, resources);
    await expect.poll(() => entry("groove") && entry("folder:assets/drums")).toBeTruthy();
    const name = [...entry("groove")!.querySelectorAll("span")].find(
      (one) => one.childElementCount === 0 && one.textContent === "Groove",
    )!;
    await userEvent.dragAndDrop(
      by === "name" ? name : entry("groove")!,
      entry("folder:assets/drums")!,
    );
    await expect.poll(() => moved).toEqual(["groove to drums"]);
  },
);

it.each(["grid", "list", "tree"] satisfies ExplorerView[])(
  "drops on the folder under the pointer in %s, scrolled down",
  async (view) => {
    const { host, moved, entry } = await draw(view, [
      ...Array.from({ length: 300 }, (_, index) => ({
        key: `beat${index}`,
        name: `Beat ${index}`,
        location: "assets",
        folder: `drums ${String(index).padStart(3, "0")}`,
        kind: "Patch",
      })),
      { key: "groove", name: "Groove", location: "assets", folder: "", kind: "Patch" },
    ]);
    const content = host.querySelector<HTMLElement>("[data-explorer-content]")!;
    await expect.poll(() => entry("folder:assets/drums 000")).toBeTruthy();
    // To the end, where the resource is: its rows are measured as they come, so it is gone to again.
    await expect
      .poll(() => {
        content.scrollTop = content.scrollHeight;
        return entry("groove") && entry("folder:assets/drums 295");
      })
      .toBeTruthy();
    expect(content.scrollTop).toBeGreaterThan(500);
    await userEvent.dragAndDrop(entry("groove")!, entry("folder:assets/drums 295")!);
    await expect.poll(() => moved).toEqual(["groove to drums 295"]);
  },
);
