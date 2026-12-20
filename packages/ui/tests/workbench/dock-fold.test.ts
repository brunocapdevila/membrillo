// @vitest-environment happy-dom
/**
 * A dock's folds: a group folds to a strip and back, and a
 * dock inside another's panel keeps F6 and the outer dock's drops among its own groups.
 */
import "./style-scope.ts";
import { act, createElement as h, StrictMode, type ReactNode, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test";
import { DockView, type PanelSpec } from "../../src/workbench/dock-view.tsx";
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

const panel = (title: string, render: () => ReactNode = () => h("p", null, title)): PanelSpec => ({
  title,
  render,
});

/** A dock holding its own layout, told back through `seen`. */
function Held({
  start,
  panels,
  foldable,
  seen,
}: {
  start: Layout;
  panels: Record<string, PanelSpec>;
  foldable?: boolean;
  seen?: (layout: Layout) => void;
}) {
  const [layout, setLayout] = useState(start);
  return h(DockView, {
    layout,
    onLayoutChange: (next: Layout) => {
      seen?.(next);
      setLayout(next);
    },
    panels,
    foldable,
  });
}

const stacked = (): Layout => ({
  root: split("side", "row", [
    tabs("preview", ["preview"]),
    split("stack", "column", [tabs("top", ["tree"]), tabs("bottom", ["properties"])]),
  ]),
  floating: [],
});
const panels = {
  preview: panel("Preview"),
  tree: panel("Hierarchy"),
  properties: panel("Properties"),
};
const fold = (label: string) =>
  container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const group = (id: string) => container.querySelector<HTMLElement>(`[data-dock-group="${id}"]`)!;

const press = (id: string, name: string) =>
  act(async () => group(id).querySelector<HTMLElement>(`[aria-label="${name}"]`)!.click());

it("folds a group to a strip by its minimise, in a column or a row, and opens it again", async () => {
  let last: Layout | undefined;
  await render(h(Held, { start: stacked(), panels, seen: (l) => (last = l) }));
  expect(container.querySelectorAll('[aria-label="Minimise group"]')).toHaveLength(3);
  await press("top", "Minimise group");
  expect(groupOf(last!, "tree")?.folded).toBe(true);
  expect(group("top").dataset.strip).toBe("column");
  // Its header stays, its panels do not; it takes no room, and no line beside it to resize.
  expect(group("top").querySelector("[role=tab]")?.textContent).toBe("Hierarchy");
  expect(group("top").lastElementChild!.hasAttribute("inert")).toBe(true);
  expect(container.querySelectorAll("[role=separator]")).toHaveLength(1);
  await press("top", "Open group");
  expect(groupOf(last!, "tree")?.folded).toBeUndefined();
  expect(container.querySelectorAll("[role=separator]")).toHaveLength(2);
  await press("preview", "Minimise group");
  expect(group("preview").dataset.strip).toBe("row");
});

it("has one fold a group: a minimise, or a section's chevron where its parts fold", async () => {
  const folds = () => [
    container.querySelectorAll("[data-fold]").length,
    container.querySelectorAll('[aria-label="Minimise group"]').length,
  ];
  await render(h(Held, { start: stacked(), panels, foldable: true }));
  expect(folds()).toEqual([0, 3]);
});

it("has no minimise on a group alone: nothing is beside it", async () => {
  await render(h(Held, { start: { root: tabs("alone", ["tree"]), floating: [] }, panels }));
  expect(container.querySelector('[aria-label="Minimise group"]')).toBeNull();
  expect(container.querySelector('[aria-label="Maximise group"]')).not.toBeNull();
});

it("keeps F6 in a dock nested in another's panel", async () => {
  // happy-dom lays nothing out: every group is in sight.
  Object.defineProperty(HTMLElement.prototype, "offsetParent", {
    configurable: true,
    get(this: HTMLElement) {
      return this.parentElement;
    },
  });
  const inner = h(Held, { start: stacked(), panels, foldable: true });
  const outer: Layout = {
    root: split("outer", "row", [tabs("library", ["library"]), tabs("editor", ["editor"])]),
    floating: [],
  };
  await render(
    h(Held, {
      start: outer,
      panels: { library: panel("Library"), editor: panel("Editor", () => inner) },
    }),
  );
  const tabOf = (id: string) =>
    group(id).querySelector<HTMLElement>("[role=tab][aria-selected=true]")!;
  await act(async () => tabOf("top").focus());
  await act(async () => {
    tabOf("top").dispatchEvent(new KeyboardEvent("keydown", { key: "F6", bubbles: true }));
  });
  // The inner dock's next group, not the outer dock's first.
  expect(document.activeElement).toBe(tabOf("bottom"));
  delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
});

const tabIn = (id: string, title: string) =>
  [...group(id).querySelectorAll<HTMLElement>("[role=tab]")].find((t) => t.textContent === title)!;

it("keeps a group folded that its column leaves alone in a row, with a way to open it", async () => {
  let last: Layout | undefined;
  const start: Layout = {
    root: split("side", "row", [
      tabs("preview", ["preview"]),
      split("stack", "column", [
        { ...tabs("top", ["tree"]), folded: true },
        tabs("bottom", ["properties"]),
      ]),
    ]),
    floating: [],
  };
  await render(
    h(Held, {
      start,
      panels: {
        preview: panel("Preview"),
        tree: panel("Hierarchy"),
        properties: panel("Properties"),
      },
      foldable: true,
      seen: (l) => (last = l),
    }),
  );
  await act(async () => {
    tabIn("bottom", "Properties").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Delete", bubbles: true }),
    );
  });
  expect(groupOf(last!, "properties")).toBeUndefined();
  // Upright in the row now.
  expect(group("top").dataset.strip).toBe("row");
  await act(async () => fold("Open group")!.click());
  expect(group("top").dataset.folded).toBeUndefined();
});

it("keeps a line between the open groups either side of a folded one", async () => {
  const start: Layout = {
    root: split("stack", "column", [
      tabs("a", ["a"]),
      { ...tabs("b", ["b"]), folded: true },
      tabs("c", ["c"]),
    ]),
    floating: [],
  };
  await render(
    h(Held, { start, panels: { a: panel("A"), b: panel("B"), c: panel("C") }, foldable: true }),
  );
  expect(group("b").dataset.folded).toBe("true");
  expect(container.querySelectorAll("[role=separator]").length).toBeGreaterThanOrEqual(1);
});

it("drops an outer dock's tab dragged over a nested dock on the group holding that dock", async () => {
  let last: Layout | undefined;
  const innerPanels = { tree: panel("Hierarchy"), properties: panel("Properties") };
  const inner = h(Held, {
    start: {
      root: split("stack", "column", [tabs("top", ["tree"]), tabs("bottom", ["properties"])]),
      floating: [],
    },
    panels: innerPanels,
  });
  const outer: Layout = {
    root: split("outer", "row", [
      tabs("library", ["library", "extra"]),
      tabs("editor", ["editor"]),
    ]),
    floating: [],
  };
  const box = (left: number, top: number, width: number, height: number) =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.dataset.dockGroup === "top") return box(600, 100, 300, 300);
    if (this.dataset.dockGroup === "editor") return box(500, 0, 500, 1000);
    if (this.dataset.dockArea !== undefined)
      return this.parentElement?.closest("[data-dock-group]")
        ? box(500, 0, 500, 1000)
        : box(0, 0, 1000, 1000);
    return box(0, 0, 0, 0);
  });
  try {
    await render(
      h(Held, {
        start: outer,
        panels: {
          library: panel("Library"),
          extra: panel("Extra"),
          editor: panel("Editor", () => inner),
        },
        seen: (l) => (last = l),
      }),
    );
    const innerBody = group("top").querySelector("p")!;
    expect(innerBody.textContent).toBe("Hierarchy");
    vi.spyOn(document, "elementFromPoint").mockReturnValue(innerBody);
    const tab = group("library").querySelector<HTMLElement>('[data-panel="library"]')!;
    await act(async () => {
      tab.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 100, clientY: 10 }),
      );
    });
    await act(async () => {
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 750, clientY: 250 }));
    });
    const drop = [...container.querySelectorAll<HTMLElement>("div[style]")].find(
      (el) => el.style.left !== "" && el.style.height !== "",
    );
    // The outer dock's editor group, centre: its box relative to the outer root.
    expect
      .soft(drop && [drop.style.left, drop.style.top, drop.style.width, drop.style.height])
      .toEqual(["500px", "0px", "500px", "1000px"]);
    await act(async () => {
      window.dispatchEvent(new PointerEvent("pointerup", { clientX: 750, clientY: 250 }));
    });
    expect(groupOf(last!, "library")?.id).toBe("editor");
  } finally {
    vi.restoreAllMocks();
  }
});
