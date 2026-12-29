/**
 * What is chosen while the explorer filters stays chosen, and is shown again once nothing
 * filters (the words cleared, the last kind let go): scrolled into sight, the tree unfolded down
 * to it. The kinds' menu keeps the kinds ticked, shown as chips.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import {
  createExplorerModel,
  Explorer,
  type ExplorerModel,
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

// Many at the top, so the list scrolls; the one sought deep in a folder, folded.
const resources: Resource[] = [
  ...Array.from({ length: 40 }, (_, index) => ({
    key: `Scene ${String(index).padStart(2, "0")}`,
    name: `Scene ${String(index).padStart(2, "0")}`,
    location: "assets",
    folder: "",
    kind: "Scene",
  })),
  { key: "Crate", name: "Crate", location: "assets", folder: "zz/props", kind: "Prefab" },
];
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

function mount(view: "tree" | "grid"): { host: HTMLElement; model: ExplorerModel } {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view, filter: "", expanded: [], scrollTop: 0 },
  });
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
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Navigation />
              <Explorer.Breadcrumbs />
              <Explorer.Search />
              <Explorer.ViewPicker />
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
  return { host, model };
}

const row = (host: HTMLElement, key: string) =>
  host.querySelector<HTMLElement>(`[data-key="${key}"]`);
const inSight = (host: HTMLElement, key: string) => {
  const element = row(host, key);
  const content = host.querySelector("[data-explorer-content]");
  if (!element || !content) return false;
  const a = element.getBoundingClientRect();
  const b = content.getBoundingClientRect();
  return a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
};

for (const [what, filter, clear] of [
  ["the words are cleared", (model: ExplorerModel) => model.filter("crate"), "words"],
  ["the last kind is let go", (model: ExplorerModel) => model.filterKinds(["Prefab"]), "kinds"],
] as const)
  for (const view of ["tree", "grid"] as const)
    it(`shows what was chosen again in the ${view} once ${what}`, async () => {
      const { host, model } = mount(view);
      await until(() => row(host, "Scene 00") !== null, "the entries");
      filter(model);
      await until(() => row(host, "Crate") !== null, "the match");
      model.update({ chosen: "Crate", selection: ["Crate"] });
      if (clear === "words") model.filter("");
      else model.filterKinds([]);
      await until(() => inSight(host, "Crate"), "the chosen in sight");
      expect(model.snapshot().chosen).toBe("Crate");
      await until(() => row(host, "Crate")?.getAttribute("aria-selected") === "true", "it chosen");
      await until(() => row(host, "Scene 00") !== null || view === "grid", "all of them again");
      expect(inSight(host, "Crate")).toBe(true);
    });

it("keeps the kinds ticked in its menu, as chips each let go by its cross", async () => {
  const { host, model } = mount("grid");
  await until(() => row(host, "Scene 00") !== null, "the entries");
  host.querySelector<HTMLElement>('button[aria-label="Kinds"]')!.click();
  await until(() => document.querySelector('[role="menu"][aria-label="Kinds"]') !== null, "menu");
  const prefab = [...document.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')].find(
    (item) => item.textContent?.includes("Prefab"),
  );
  expect(prefab?.textContent).toContain("1");
  prefab!.click();
  await until(() => model.snapshot().kinds?.join() === "Prefab", "the kind kept");
  await until(() => row(host, "Scene 00") === null && row(host, "Crate") !== null, "filtered");
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const remove = await (async () => {
    await until(
      () => host.querySelector('[aria-label="Remove Prefab from the filter"]') !== null,
      "the chip",
    );
    return host.querySelector<HTMLElement>('[aria-label="Remove Prefab from the filter"]')!;
  })();
  remove.click();
  await until(() => model.snapshot().kinds?.length === 0, "every kind");
});
