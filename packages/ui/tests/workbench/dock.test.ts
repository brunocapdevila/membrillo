import { describe, expect, it } from "vite-plus/test";
import {
  activate,
  addPanel,
  floatPanel,
  freshId,
  groupOf,
  groupsOf,
  minShare,
  movePanel,
  normalise,
  panelsOf,
  placeFloating,
  raiseFloating,
  removePanel,
  resizeSplit,
  split,
  tabs,
  type Layout,
  type Split,
} from "../src/dock.ts";

/** Explorer on the left; the editor over the console on the right. */
const ide = (): Layout => ({
  root: split(
    "s1",
    "row",
    [
      tabs("left", ["explorer", "search"]),
      split(
        "s2",
        "column",
        [tabs("main", ["scene", "graph"]), tabs("bottom", ["console"])],
        [0.7, 0.3],
      ),
    ],
    [0.25, 0.75],
  ),
  floating: [],
});

const rect = { x: 10, y: 20, width: 300, height: 200 };

describe("a dock layout", () => {
  it("lists its groups and panels, docked then floating", () => {
    const layout = floatPanel(ide(), "search", rect);
    expect(groupsOf(layout).map((g) => g.id)).toEqual(["left", "main", "bottom", "group1"]);
    expect(panelsOf(layout)).toEqual(["explorer", "scene", "graph", "console", "search"]);
    expect(groupOf(layout, "graph")?.id).toBe("main");
    expect(groupOf(layout, "nothing")).toBeUndefined();
  });

  it("finds ids nothing uses", () => {
    expect(freshId(ide(), "s")).toBe("s3");
    expect(freshId(ide(), "group")).toBe("group1");
  });

  it("activates a panel's tab", () => {
    expect(groupOf(activate(ide(), "graph"), "graph")?.active).toBe("graph");
  });

  it("removes a panel, the next tab taking over, empty groups and splits tidied", () => {
    let layout = removePanel(ide(), "scene");
    expect(groupOf(layout, "graph")?.active).toBe("graph");
    layout = removePanel(layout, "console");
    // The right column is down to one group: the column split melts away.
    expect((layout.root as Split).children.map((c) => c.id)).toEqual(["left", "main"]);
    layout = removePanel(removePanel(removePanel(layout, "explorer"), "search"), "graph");
    expect(layout.root).toBeNull();
  });

  it("keeps the active tab when another is removed", () => {
    expect(groupOf(removePanel(ide(), "graph"), "scene")?.active).toBe("scene");
  });

  it("adds panels to a group, the first group, or as the whole layout", () => {
    expect(groupOf(addPanel(ide(), "log", "bottom"), "log")?.id).toBe("bottom");
    expect(groupOf(addPanel(ide(), "log"), "log")?.id).toBe("left");
    expect(addPanel({ root: null, floating: [] }, "log").root).toEqual(tabs("group1", ["log"]));
    // An open panel is just shown.
    expect(groupOf(addPanel(ide(), "graph", "bottom"), "graph")).toMatchObject({
      id: "main",
      active: "graph",
    });
  });

  it("moves a panel among another group's tabs, at a place or last", () => {
    let layout = movePanel(ide(), "console", "main", "center", 0);
    expect(groupOf(layout, "console")).toMatchObject({ id: "main", active: "console" });
    expect(groupOf(layout, "scene")?.panels).toEqual(["console", "scene", "graph"]);
    expect(layout.root?.kind === "split" && layout.root.children).toHaveLength(2);
    layout = movePanel(layout, "explorer", "main", "center");
    expect(groupOf(layout, "explorer")?.panels.at(-1)).toBe("explorer");
  });

  it("reorders tabs within their own group", () => {
    const layout = movePanel(ide(), "graph", "main", "center", 0);
    expect(groupOf(layout, "graph")?.panels).toEqual(["graph", "scene"]);
  });

  it("splits a group to put a panel beside it", () => {
    // Beside a group across its split's axis: the group becomes a split.
    const layout = movePanel(ide(), "console", "left", "bottom");
    const left = (layout.root as Split).children[0] as Split;
    expect(left).toMatchObject({ kind: "split", direction: "column", sizes: [0.5, 0.5] });
    expect(left.children.map((c) => c.kind === "tabs" && c.panels)).toEqual([
      ["explorer", "search"],
      ["console"],
    ]);
  });

  it("joins the split already running that way, sharing the target's space", () => {
    const layout = movePanel(ide(), "search", "main", "top");
    const column = (layout.root as Split).children[1] as Split;
    expect(column.children.map((c) => c.kind === "tabs" && c.panels)).toEqual([
      ["search"],
      ["scene", "graph"],
      ["console"],
    ]);
    expect(column.sizes).toEqual([0.35, 0.35, 0.3]);
  });

  it("puts a panel before or after on each side", () => {
    const right = movePanel(ide(), "console", "left", "right");
    expect((right.root as Split).children.map((c) => c.id)).toEqual(["left", "group1", "main"]);
    const left = movePanel(ide(), "console", "left", "left");
    expect((left.root as Split).children.map((c) => c.id)).toEqual(["group1", "left", "main"]);
  });

  it("finds a nested target past other groups", () => {
    const layout = movePanel(ide(), "explorer", "bottom", "left");
    const column = (layout.root as Split).children[1] as Split;
    expect(column.children[1]).toMatchObject({ kind: "split", direction: "row" });
  });

  it("splits a lone group at the root", () => {
    const layout = movePanel({ root: tabs("g", ["a", "b"]), floating: [] }, "b", "g", "right");
    expect(layout.root).toMatchObject({ kind: "split", direction: "row" });
  });

  it("does nothing for a lone panel on its own edge, or unknown panels and groups", () => {
    const layout = ide();
    expect(movePanel(layout, "console", "bottom", "left")).toBe(layout);
    expect(movePanel(layout, "nothing", "main", "center")).toBe(layout);
    expect(movePanel(layout, "console", "nowhere", "center")).toBe(layout);
  });

  it("floats a panel in a window, and docks it back", () => {
    let layout = floatPanel(ide(), "console", rect);
    expect(layout.floating).toEqual([{ ...rect, group: tabs("group1", ["console"]) }]);
    expect(floatPanel(layout, "nothing", rect)).toBe(layout);
    layout = movePanel(layout, "console", "main", "center");
    expect(layout.floating).toEqual([]);
  });

  it("joins a floating group's tabs, from the centre or an edge", () => {
    let layout = floatPanel(ide(), "console", rect);
    layout = movePanel(layout, "graph", "group1", "right");
    expect(layout.floating[0]!.group.panels).toEqual(["console", "graph"]);
  });

  it("places and raises floating windows", () => {
    let layout = floatPanel(floatPanel(ide(), "console", rect), "graph", rect);
    layout = placeFloating(layout, "group1", { x: 1, y: 2, width: 3, height: 4 });
    expect(layout.floating[0]).toMatchObject({ x: 1, y: 2, width: 3, height: 4 });
    const raised = raiseFloating(layout, "group1");
    expect(raised.floating.map((f) => f.group.id)).toEqual(["group2", "group1"]);
    expect(raiseFloating(raised, "group1")).toBe(raised);
    expect(raiseFloating(raised, "nothing")).toBe(raised);
  });

  it("resizes a split's boundary, keeping both sides above the minimum", () => {
    let layout = resizeSplit(ide(), "s2", 0, 0.1);
    const column = () => (layout.root as Split).children[1] as Split;
    expect(column().sizes[0]).toBeCloseTo(0.8);
    layout = resizeSplit(layout, "s2", 0, 1);
    expect(column().sizes[1]).toBeCloseTo(minShare);
    layout = resizeSplit(layout, "s2", 0, -2);
    expect(column().sizes[0]).toBeCloseTo(minShare);
    expect(resizeSplit(layout, "s2", 5, 0.1)).toEqual(layout);
    expect(resizeSplit({ root: null, floating: [] }, "s2", 0, 0.1).root).toBeNull();
  });

  it("normalises: same-direction splits melt into their parent, proportions kept", () => {
    const nested = split(
      "a",
      "row",
      [tabs("x", ["1"]), split("b", "row", [tabs("y", ["2"]), tabs("z", ["3"])])],
      [0.5, 0.5],
    );
    const flat = normalise(nested) as Split;
    expect(flat.children.map((c) => c.id)).toEqual(["x", "y", "z"]);
    expect(flat.sizes).toEqual([0.5, 0.25, 0.25]);
    expect(normalise(null)).toBeNull();
    expect(normalise(split("e", "row", [tabs("x", [])]))).toBeNull();
  });

  it("survives a round trip through JSON", () => {
    const layout = floatPanel(ide(), "console", rect);
    expect(JSON.parse(JSON.stringify(layout))).toEqual(layout);
  });
});
