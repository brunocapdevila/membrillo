import { I18nProvider } from "../../src/index.ts";
import { useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { DockView, split, tabs, type Layout, type PanelSpec } from "../../src/workbench/index.ts";

/**
 * A side panel resized draws the split, not what is in it: no group's tabs, no panel. Every
 * pointer move made the dock's parts a new context, and every group was drawn again for it.
 */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const settle = () => new Promise((done) => setTimeout(done, 60));

const start: Layout = {
  root: split("all", "row", [
    { ...tabs("side", ["tree", "notes"]), basis: 200 },
    tabs("main", ["view"]),
  ]),
  floating: [],
};

async function shown() {
  const drawn: string[] = [];
  /** A group reads its panels' titles each time it is drawn. */
  const spec = (title: string): PanelSpec => ({
    get title() {
      drawn.push(title);
      return title;
    },
    render: () => <p>{title}</p>,
  });
  const panels = { tree: spec("Tree"), notes: spec("Notes"), view: spec("View") };
  let layout = start;
  function Page() {
    const [now, setNow] = useState(start);
    layout = now;
    return <DockView layout={now} onLayoutChange={setNow} panels={panels} />;
  }
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 800px; height: 400px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Page />
    </I18nProvider>,
  );
  await expect.poll(() => host!.querySelectorAll("[role=tab]").length).toBe(3);
  await settle();
  return {
    drawn,
    layout: () => layout,
    group: (id: string) => host!.querySelector<HTMLElement>(`[data-dock-group="${id}"]`)!,
    line: () => host!.querySelector<HTMLElement>("[role=separator]")!,
  };
}

it("a side panel resized draws no group and no panel", async () => {
  const { drawn, group, line } = await shown();
  const before = group("side").getBoundingClientRect().width;
  drawn.length = 0;
  line().focus();
  for (let i = 0; i < 5; i++) await userEvent.keyboard("{ArrowRight}");
  await settle();
  expect(group("side").getBoundingClientRect().width).toBeCloseTo(before + 80, 0);
  expect(drawn).toEqual([]);
});

it("a group not drawn since a resize acts on the layout of now", async () => {
  const { group, line, layout } = await shown();
  line().focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  await userEvent.click(group("side").querySelectorAll("[role=tab]")[1]!);
  await settle();
  const side = () => (layout().root as ReturnType<typeof split>).children[0]!;
  expect(side()).toMatchObject({ active: "notes", basis: 232 });
  await userEvent.keyboard("{Delete}");
  await settle();
  expect(side()).toMatchObject({ panels: ["tree"], basis: 232 });
});

it("a group maximised after a resize fills the dock, and is restored to its size", async () => {
  const { group, line } = await shown();
  line().focus();
  await userEvent.keyboard("{ArrowRight}");
  await userEvent.click(group("side").querySelector('[aria-label="Maximise group"]')!);
  await expect.poll(() => group("side").getBoundingClientRect().width).toBeGreaterThan(700);
  await userEvent.click(group("side").querySelector('[aria-label="Restore group"]')!);
  await expect.poll(() => group("side").getBoundingClientRect().width).toBeCloseTo(216, 0);
});
