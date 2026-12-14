import { describe, expect, it } from "vite-plus/test";
import {
  floatPanel,
  groupOf,
  groupsOf,
  movePanel,
  panelsOf,
  parseLayout,
  removePanel,
  resizeSplit,
  serializeLayout,
  split,
  tabs,
  type Layout,
  type Split,
} from "../../src/workbench/dock.ts";
import {
  sidebarGroup,
  sidebarPanelIsOpen,
  sidebarPanels,
  showSidebarPanel,
  toggleSidebarPanel,
  type DockSidebar,
} from "../../src/workbench/dock-sidebar.ts";

const sidebar: DockSidebar = { id: "side", panels: ["library", "profile"], width: 260 };
const initial = (): Layout => ({
  root: split("root", "row", [sidebarGroup(sidebar), tabs("editor", ["song"])]),
  floating: [],
});
const home = (layout: Layout) => groupsOf(layout).find((group) => group.id === sidebar.id)!;

// These are view-local layout operations: no DOM, storage or app services.
describe("declared dock sidebars", () => {
  it("switches and folds only its own region, retaining resized width through serialization", () => {
    let layout = resizeSplit(initial(), "root", 0, 50, 1200);
    expect(home(layout).basis).toBe(310);
    layout = toggleSidebarPanel(layout, sidebar, "profile");
    expect(sidebarPanelIsOpen(layout, sidebar, "profile")).toBe(true);
    expect(home(layout).panels).toEqual(["library", "profile"]);
    layout = toggleSidebarPanel(layout, sidebar, "profile");
    expect(home(layout).collapsed).toBe(true);
    const restored = parseLayout(serializeLayout(layout), ["library", "profile", "song"])!;
    layout = toggleSidebarPanel(restored, sidebar, "library");
    expect(home(layout)).toMatchObject({ active: "library", basis: 310 });
    expect(home(layout).collapsed).toBeUndefined();
    expect(groupOf(layout, "song")!.id).toBe("editor");
  });

  it("does not treat arbitrary fixed groups as sidebars or enroll their panels", () => {
    const layout = initial();
    layout.root = split("root", "row", [
      ...(layout.root as Split).children,
      { ...tabs("inspector", ["inspector"]), basis: 200 },
    ]);
    expect(showSidebarPanel(layout, sidebar, "inspector")).toBe(layout);
    expect(toggleSidebarPanel(layout, sidebar, "song")).toBe(layout);
    expect(sidebarPanelIsOpen(layout, sidebar, "song")).toBe(false);
    expect(sidebar.panels).toEqual(["library", "profile"]);
  });

  it("puts a panel dropped into its group on the rail, after the declared ones, while it stays", () => {
    let dock: Layout = {
      root: split("root", "row", [sidebarGroup(sidebar), tabs("editor", ["song", "mixer"])]),
      floating: [],
    };
    dock = movePanel(dock, "mixer", "side", "center");
    expect(sidebarPanels(dock, sidebar)).toEqual(["library", "profile", "mixer"]);
    expect(sidebarPanelIsOpen(dock, sidebar, "mixer")).toBe(true);
    dock = toggleSidebarPanel(dock, sidebar, "mixer");
    expect(home(dock).collapsed).toBe(true);
    dock = toggleSidebarPanel(dock, sidebar, "mixer");
    expect(home(dock)).toMatchObject({ active: "mixer" });
    expect(home(dock).collapsed).toBeUndefined();
    dock = movePanel(dock, "mixer", "editor", "center");
    expect(sidebarPanels(dock, sidebar)).toEqual(["library", "profile"]);
    expect(toggleSidebarPanel(dock, sidebar, "mixer")).toBe(dock);
  });

  it("returns a moved or floated panel to its declared home without collapsing the editor", () => {
    let layout = movePanel(initial(), "library", "editor", "center");
    expect(sidebarPanelIsOpen(layout, sidebar, "library")).toBe(false);
    layout = toggleSidebarPanel(layout, sidebar, "library");
    expect(groupOf(layout, "library")!.id).toBe("side");
    expect(sidebarPanelIsOpen(layout, sidebar, "library")).toBe(true);
    expect(groupOf(layout, "song")!.collapsed).toBeUndefined();
    layout = floatPanel(layout, "library", { x: 10, y: 10, width: 300, height: 400 });
    layout = showSidebarPanel(layout, sidebar, "library");
    expect(layout.floating).toEqual([]);
    expect(groupOf(layout, "library")!.id).toBe("side");
    expect(panelsOf(layout).filter((panel) => panel === "library")).toHaveLength(1);
  });

  it("reopens a closed panel, then recreates a completely removed sidebar on either edge", () => {
    let layout = removePanel(initial(), "library");
    layout = showSidebarPanel(layout, sidebar, "library");
    expect(groupOf(layout, "library")!.id).toBe("side");
    layout = removePanel(removePanel(layout, "library"), "profile");
    expect(home(layout)).toBeUndefined();
    const left = showSidebarPanel(layout, sidebar, "library");
    expect((left.root as Split).children.map((node) => node.id)).toEqual(["side", "editor"]);
    expect(home(left).basis).toBe(260);
    const right = showSidebarPanel(layout, { ...sidebar, side: "right" }, "profile");
    expect((right.root as Split).children.map((node) => node.id)).toEqual(["editor", "side"]);
    expect(parseLayout(serializeLayout(right), ["library", "profile", "song"])).not.toBeNull();
  });

  it("recreates a home after every member moved elsewhere and reveals it from a maximized editor", () => {
    let layout = movePanel(initial(), "library", "editor", "center");
    layout = movePanel(layout, "profile", "editor", "center");
    layout = { ...layout, maximized: "editor" };
    layout = showSidebarPanel(layout, sidebar, "library");
    expect(layout.maximized).toBeNull();
    expect(sidebarPanelIsOpen(layout, sidebar, "library")).toBe(true);
    expect(groupOf(layout, "profile")!.id).toBe("editor");
    expect(panelsOf(layout).sort()).toEqual(["library", "profile", "song"]);
  });

  it("can fold a sidebar after closing the last editor strips the root's sizing", () => {
    const only = removePanel(initial(), "song");
    expect(home(only).basis).toBeUndefined();
    const folded = toggleSidebarPanel(only, sidebar, "library");
    expect(home(folded).collapsed).toBe(true);
    expect(home(folded).basis).toBeUndefined();
    const restored = parseLayout(serializeLayout(folded), ["library", "profile"])!;
    expect(home(restored).collapsed).toBe(true);
    expect(sidebarPanelIsOpen(folded, sidebar, "library")).toBe(false);
    expect(
      sidebarPanelIsOpen(toggleSidebarPanel(folded, sidebar, "library"), sidebar, "library"),
    ).toBe(true);
  });

  it("folds a nested home without imposing its default width on a column's height", () => {
    let layout = movePanel(initial(), "song", "side", "bottom");
    expect(home(layout).basis).toBeUndefined();
    layout = toggleSidebarPanel(layout, sidebar, "library");
    expect(home(layout).collapsed).toBe(true);
    expect(home(layout).basis).toBeUndefined();
    layout = showSidebarPanel(layout, sidebar, "profile");
    expect(sidebarPanelIsOpen(layout, sidebar, "profile")).toBe(true);
    expect(home(layout).basis).toBeUndefined();
  });

  it("can reopen a panel when the whole layout is empty", () => {
    const layout = showSidebarPanel({ root: null, floating: [] }, sidebar, "library");
    expect(sidebarPanelIsOpen(layout, sidebar, "library")).toBe(true);
    expect(home(layout).basis).toBe(260);
    expect(sidebarGroup({ ...sidebar, width: 1 }).basis).toBe(80);
  });
});
