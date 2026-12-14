// @vitest-environment happy-dom
/**
 * A `sections` dock, the parts of one editor: a lone part has no header, the
 * others a heading without ×, a foldable one folded by its whole heading, and a
 * column whose shared part folds leaves its room to the fixed one.
 */
import "./style-scope.ts";
import { act, createElement as h, StrictMode, type ReactNode, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";
import { DockView, type DockViewProps, type PanelSpec } from "../../src/workbench/dock-view.tsx";
import { groupOf, split, tabs, type Layout } from "../../src/workbench/dock.ts";

let root: Root;
let container: HTMLDivElement;
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
async function render(children: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(h(StrictMode, null, children)));
}

const panel = (title: string, more: Partial<PanelSpec> = {}): PanelSpec => ({
  title,
  render: () => h("p", null, title),
  ...more,
});

let last: Layout | undefined;
function Held({
  start,
  ...props
}: { start: Layout } & Omit<DockViewProps, "layout" | "onLayoutChange">) {
  const [layout, setLayout] = useState(start);
  return h(DockView, {
    ...props,
    layout,
    onLayoutChange: (next: Layout) => {
      last = next;
      setLayout(next);
    },
  });
}

const editor = (): Layout => ({
  root: split(
    "effect",
    "row",
    [
      tabs("preview", ["preview"]),
      {
        ...split(
          "side",
          "column",
          [tabs("top", ["tree"]), { ...tabs("bottom", ["properties"]), basis: 120 }],
          [1, 0],
        ),
        basis: 240,
      },
    ],
    [1, 0],
  ),
  floating: [],
});
const panels = {
  preview: panel("Preview", { closable: false }),
  tree: panel("Hierarchy"),
  properties: panel("Properties"),
};
const group = (id: string) => container.querySelector<HTMLElement>(`[data-dock-group="${id}"]`)!;
const header = (id: string) => group(id).firstElementChild as HTMLElement;
const folded = (id: string) => group(id).dataset.folded === "true";

it("draws no header over a lone part, and headings with no × over the others", async () => {
  await render(h(Held, { start: editor(), panels, foldable: true, variant: "sections" }));
  expect(group("preview").dataset.sections).toBe("true");
  expect(header("preview").dataset.bare).toBe("true");
  expect(header("top").dataset.bare).toBeUndefined();
  expect(header("top").dataset.folds).toBe("true");
  expect(group("top").querySelector("[role=tab]")?.hasAttribute("data-closable")).toBe(false);
  // No × drawn in any tab.
  expect(container.querySelector("[role=tab] svg")).toBeNull();
});

it("keeps a lone part's header when it has something to show", async () => {
  await render(
    h(Held, {
      start: editor(),
      panels: { ...panels, preview: panel("Preview", { actions: h("button", null, "?") }) },
      foldable: true,
      variant: "sections",
    }),
  );
  expect(header("preview").dataset.bare).toBeUndefined();
});

it("folds a part by any of its heading, its label, Enter or Space, not by its buttons", async () => {
  await render(h(Held, { start: editor(), panels, foldable: true, variant: "sections" }));
  const label = () => group("top").querySelector<HTMLElement>('[data-panel="tree"]')!;
  const tab = () => group("top").querySelector<HTMLElement>("[role=tab]")!;
  await act(async () => label().click());
  expect(folded("top")).toBe(true);
  await act(async () => header("top").click());
  expect(folded("top")).toBe(false);
  // Its fold button folds once, not twice.
  await act(async () => group("top").querySelector<HTMLButtonElement>("[data-fold]")!.click());
  expect(folded("top")).toBe(true);
  const press = (key: string) =>
    act(async () => {
      tab().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });
  await press("Enter");
  expect(folded("top")).toBe(false);
  await press(" ");
  expect(folded("top")).toBe(true);
  expect(groupOf(last!, "tree")?.folded).toBe(true);
});

it("stacks a column's parts as tall as their content, with no line to resize them by", async () => {
  await render(h(Held, { start: editor(), panels, foldable: true, variant: "sections" }));
  const pane = (id: string) => group(id).parentElement as HTMLElement;
  expect(group("top").dataset.accordion).toBe("true");
  expect(group("preview").dataset.accordion).toBeUndefined();
  expect(pane("top").style.flex).toBe("0 1 auto");
  expect(pane("bottom").style.flex).toBe("0 1 auto");
  // The line beside the preview stays; none between the column's parts.
  expect(container.querySelectorAll("[role=separator]")).toHaveLength(1);
  await act(async () => header("top").click());
  expect(pane("top").style.flex).toBe("0 0 auto");
  expect(pane("bottom").style.flex).toBe("0 1 auto");
});

it("lets a split among a column's parts take the room left", async () => {
  const start: Layout = {
    root: split("side", "column", [
      tabs("top", ["tree"]),
      split("pair", "row", [tabs("left", ["preview"]), tabs("right", ["properties"])]),
    ]),
    floating: [],
  };
  await render(h(Held, { start, panels, variant: "sections" }));
  // The column's panes: the part's, then the split's.
  const panes = group("top").parentElement!.parentElement!.children;
  expect((panes[0] as HTMLElement).style.flex).toBe("0 1 auto");
  expect((panes[1] as HTMLElement).style.flex).toMatch(/^1 1 0(px)?$/);
});

it("leaves a panels dock's headings as tabs", async () => {
  await render(h(Held, { start: editor(), panels, foldable: true }));
  expect(header("preview").dataset.bare).toBeUndefined();
  expect(group("top").dataset.sections).toBeUndefined();
  await act(async () => header("top").click());
  expect(folded("top")).toBe(false);
});

it("chooses another tab of a section without folding it; the one shown folds", async () => {
  const start = editor();
  const side = (start.root as { children: Layout["root"][] }).children[1] as {
    children: Layout["root"][];
  };
  side.children[0] = tabs("top", ["tree", "notes"]);
  await render(
    h(Held, {
      start,
      panels: { ...panels, notes: panel("Notes") },
      foldable: true,
      variant: "sections",
    }),
  );
  const label = (id: string) => group("top").querySelector<HTMLElement>(`[data-panel="${id}"]`)!;
  const tabOf = (id: string) => label(id).closest<HTMLElement>("[role=tab]")!;
  await act(async () => label("notes").click());
  expect(folded("top")).toBe(false);
  await act(async () => {
    tabOf("tree").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
  expect(folded("top")).toBe(false);
  await act(async () => label(groupOf(last ?? start, "tree")!.active).click());
  expect(folded("top")).toBe(true);
});
