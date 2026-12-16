// @vitest-environment happy-dom
import "./style-scope.ts";
import { act, createElement as h, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it } from "vite-plus/test";
import { sidebarGroup, type DockSidebar } from "../../src/workbench/dock-sidebar.ts";
import { DockView, type PanelSpec } from "../../src/workbench/dock-view.tsx";
import { split, tabs, type Layout } from "../../src/workbench/dock.ts";
import { IconRailItem } from "../../src/navigation/icon-rail.tsx";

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

const left: DockSidebar = { id: "left", panels: ["library", "profile"] };
const panel = (title: string, actions?: ReactNode): PanelSpec => ({
  title,
  render: () => h("p", null, title),
  actions,
});
const header = (group: string) =>
  container.querySelector<HTMLElement>(`[data-dock-group="${group}"] > div`)!;
const dock = (layout: Layout, panels: Record<string, PanelSpec>) =>
  h(DockView, { layout, onLayoutChange: () => {}, panels, sidebars: [left] });

it("leaves a sidebar's panels to its rail: its group's header says railed, bare with nothing else in it", async () => {
  const layout: Layout = {
    root: split("s", "row", [sidebarGroup(left), tabs("centre", ["editor"])]),
    floating: [],
  };
  await render(
    dock(layout, {
      library: panel("Library"),
      profile: panel("Profile"),
      editor: panel("Editor"),
    }),
  );
  expect(header("left").dataset.railed).toBe("bare");
  expect(header("left").querySelector("[data-railed-title]")).toBeNull();
  // The rail lists them; the other groups keep their strips.
  expect(container.querySelectorAll("[data-sidebar] button").length).toBe(2);
  expect(header("centre").dataset.railed).toBeUndefined();
});

it("keeps the header's row for the active panel's actions; a panel dropped into the sidebar is on its rail and keeps the strip, to leave by", async () => {
  const withActions: Layout = {
    root: split("s", "row", [sidebarGroup(left), tabs("centre", ["editor"])]),
    floating: [],
  };
  const panels = {
    library: panel("Library", h("button", null, "?")),
    profile: panel("Profile"),
    editor: panel("Editor"),
  };
  await render(dock(withActions, panels));
  expect(header("left").dataset.railed).toBe("");
  // The strip is hidden: the panel shown is named in the row.
  expect(header("left").querySelector("[data-railed-title]")?.textContent).toBe("Library");
  await act(async () => root.unmount());
  container.remove();
  const foreign: Layout = {
    root: split("s", "row", [
      { ...sidebarGroup(left), panels: ["library", "profile", "editor"] },
      tabs("centre", ["other"]),
    ]),
    floating: [],
  };
  await render(dock(foreign, { ...panels, other: panel("Other") }));
  // The dropped panel is the rail's third entry; the strip stays, its tab the way out.
  const rail = [...container.querySelectorAll("[data-sidebar] button")].map((b) =>
    b.getAttribute("aria-label"),
  );
  expect(rail).toEqual(["Collapse Library", "Show Profile", "Show Editor"]);
  expect(header("left").dataset.railed).toBeUndefined();
});

it("leaves a panel another sidebar declares on that sidebar's rail only", async () => {
  const right: DockSidebar = { id: "right", panels: ["outline"], side: "right" };
  const layout: Layout = {
    root: split("s", "row", [
      { ...sidebarGroup(left), panels: ["profile"], active: "profile" },
      tabs("centre", ["editor"]),
      { ...sidebarGroup(right), panels: ["outline", "library"] },
    ]),
    floating: [],
  };
  await render(
    h(DockView, {
      layout,
      onLayoutChange: () => {},
      panels: {
        library: panel("Library"),
        profile: panel("Profile"),
        editor: panel("Editor"),
        outline: panel("Outline"),
      },
      sidebars: [left, right],
    }),
  );
  const rail = (id: string) =>
    [...container.querySelectorAll(`[role="toolbar"][data-sidebar="${id}"] button`)].map((b) =>
      b.getAttribute("aria-label"),
    );
  expect(rail("left")).toEqual(["Show Library", "Collapse Profile"]);
  expect(rail("right")).toEqual(["Collapse Outline"]);
});

it("gives a maximised sidebar group its strip back (the rails are hidden then)", async () => {
  const layout: Layout = {
    root: split("s", "row", [sidebarGroup(left), tabs("centre", ["editor"])]),
    floating: [],
  };
  const panels = { library: panel("Library"), profile: panel("Profile"), editor: panel("Editor") };
  await render(dock(layout, panels));
  await act(async () => root.unmount());
  container.remove();
  await render(dock({ ...layout, maximized: "left" }, panels));
  expect(header("left").dataset.railed).toBeUndefined();
});

it("draws a panel's icon as a tile, its title the button's name, the one shown expanded", async () => {
  const layout: Layout = {
    root: split("s", "row", [sidebarGroup(left), tabs("centre", ["editor"])]),
    floating: [],
  };
  await render(
    dock(layout, {
      library: { ...panel("Library"), icon: h("svg", { "data-icon": "library" }) },
      profile: panel("Profile"),
      editor: panel("Editor"),
    }),
  );
  const [library, profile] = container.querySelectorAll<HTMLButtonElement>("[data-sidebar] button");
  expect(library!.querySelector("[data-icon=library]")).not.toBeNull();
  expect(library!.textContent).toBe("");
  expect(library!.getAttribute("aria-label")).toBe("Collapse Library");
  expect(library!.getAttribute("aria-expanded")).toBe("true");
  // Without an icon, the title down the rail.
  expect(profile!.textContent).toBe("Profile");
  expect(profile!.getAttribute("aria-expanded")).toBe("false");
});

it("puts a sidebar's own items at its rail's end, after its panels', and keeps the rail with no panel in it", async () => {
  const settings = h(IconRailItem, { label: "Settings", icon: h("svg", null) });
  const withEnd: DockSidebar = { ...left, railEnd: settings };
  const names = () =>
    [...container.querySelectorAll("[data-sidebar] button")].map((b) =>
      b.getAttribute("aria-label"),
    );
  const panels = { library: panel("Library"), profile: panel("Profile"), editor: panel("Editor") };
  await render(
    h(DockView, {
      layout: {
        root: split("s", "row", [sidebarGroup(left), tabs("centre", ["editor"])]),
        floating: [],
      },
      onLayoutChange: () => {},
      panels,
      sidebars: [withEnd],
    }),
  );
  expect(names()).toEqual(["Collapse Library", "Show Profile", "Settings"]);
  await act(async () => root.unmount());
  container.remove();
  // A panel named in `endPanels` stands at the end, before the sidebar's own items.
  await render(
    h(DockView, {
      layout: {
        root: split("s", "row", [sidebarGroup(left), tabs("centre", ["editor"])]),
        floating: [],
      },
      onLayoutChange: () => {},
      panels,
      sidebars: [{ ...withEnd, endPanels: ["library"] }],
    }),
  );
  expect(names()).toEqual(["Show Profile", "Collapse Library", "Settings"]);
  await act(async () => root.unmount());
  container.remove();
  const none: DockSidebar = { id: "left", panels: [], railEnd: settings };
  await render(
    h(DockView, {
      layout: { root: tabs("centre", ["editor"]), floating: [] },
      onLayoutChange: () => {},
      panels,
      sidebars: [none],
    }),
  );
  expect(names()).toEqual(["Settings"]);
});

it("gives each group of the dock a maximise at its header's end, a restore once maximised", async () => {
  let changed: Layout | undefined;
  const layout: Layout = {
    root: split("s", "row", [tabs("a", ["editor"]), tabs("b", ["preview"])]),
    floating: [],
  };
  const panels = { editor: panel("Editor"), preview: panel("Preview") };
  await render(h(DockView, { layout, onLayoutChange: (next) => (changed = next), panels }));
  const button = header("b").querySelector<HTMLButtonElement>('[aria-label="Maximise group"]')!;
  await act(async () => button.click());
  expect(changed?.maximized).toBe("b");
  await act(async () =>
    root.render(h(DockView, { layout: changed!, onLayoutChange: () => {}, panels })),
  );
  expect(header("b").querySelector('[aria-label="Restore group"]')).not.toBeNull();
});

it("maximises a group on a double-click on its strip's empty part, not on its actions", async () => {
  let changed: Layout | undefined;
  const layout: Layout = {
    root: split("s", "row", [tabs("a", ["editor"]), tabs("b", ["preview"])]),
    floating: [],
  };
  const panels = {
    editor: panel("Editor", h("button", { "data-action": "help" }, "?")),
    preview: panel("Preview"),
  };
  await render(h(DockView, { layout, onLayoutChange: (next) => (changed = next), panels }));
  const dblclick = (target: Element) =>
    act(async () => {
      target.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
  await dblclick(header("a").querySelector("[data-action=help]")!);
  expect(changed).toBeUndefined();
  await dblclick(header("a"));
  expect(changed?.maximized).toBe("a");
});
