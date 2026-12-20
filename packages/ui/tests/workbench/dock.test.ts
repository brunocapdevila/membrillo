import { describe, expect, it } from "vite-plus/test";
import {
  activate,
  addPanel,
  areaOf,
  closeFloating,
  dockPanel,
  dockToEdge,
  edgeBasis,
  floatPanel,
  freshId,
  groupOf,
  groupsOf,
  layoutVersion,
  mainArea,
  minBasis,
  minShare,
  movePanel,
  moveTab,
  openGroup,
  nextGroup,
  normalise,
  panelsOf,
  parseLayout,
  placeFloating,
  raiseFloating,
  removePanel,
  resizeSplit,
  revealPanel,
  serializeLayout,
  sidebarOf,
  takesNoRoom,
  toggleCollapsedNode,
  toggleFoldedGroup,
  split,
  tabs,
  toggleMaximizedGroup,
  type DockNode,
  type Layout,
  type Split,
  type TabGroup,
} from "../../src/workbench/dock.ts";
import { extentAfter, panelsInSight } from "../../src/workbench/dock-rooms.ts";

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

  it("floats a panel in a window of its own, and docks it back", () => {
    let layout = floatPanel(ide(), "console", rect);
    expect(layout.floating).toEqual([
      { ...rect, id: "window1", root: tabs("group1", ["console"]) },
    ]);
    expect(areaOf(layout, "group1")).toBe("window1");
    expect(areaOf(layout, "main")).toBe(mainArea);
    expect(areaOf(layout, "nowhere")).toBeUndefined();
    expect(floatPanel(layout, "nothing", rect)).toBe(layout);
    layout = movePanel(layout, "console", "main", "center");
    expect(layout.floating).toEqual([]);
  });

  it("splits inside a window: every window is a dock", () => {
    let layout = floatPanel(ide(), "console", rect);
    layout = movePanel(layout, "graph", "group1", "right");
    const inside = layout.floating[0]!.root as Split;
    expect(inside).toMatchObject({ kind: "split", direction: "row" });
    expect(inside.children.map((c) => (c as TabGroup).panels)).toEqual([["console"], ["graph"]]);
    layout = movePanel(layout, "scene", "group1", "center");
    expect(groupOf(layout, "scene")?.id).toBe("group1");
  });

  it("brings a panel back to the main area's first group", () => {
    let layout = floatPanel(ide(), "console", rect);
    layout = dockPanel(layout, "console");
    expect(groupOf(layout, "console")?.id).toBe("left");
    expect(layout.floating).toEqual([]);
    // With the main area empty, the panel becomes its only group.
    const alone: Layout = { root: null, floating: [{ ...rect, id: "w", root: tabs("g", ["a"]) }] };
    expect(dockPanel(alone, "a")).toEqual({ root: tabs("group1", ["a"]), floating: [] });
    expect(dockPanel({ root: null, floating: [] }, "a")).toEqual({ root: null, floating: [] });
  });

  it("places, raises and closes floating windows", () => {
    let layout = floatPanel(floatPanel(ide(), "console", rect), "graph", rect);
    layout = placeFloating(layout, "window1", { x: 1, y: 2, width: 3, height: 4 });
    expect(layout.floating[0]).toMatchObject({ x: 1, y: 2, width: 3, height: 4 });
    const raised = raiseFloating(layout, "window1");
    expect(raised.floating.map((f) => f.id)).toEqual(["window2", "window1"]);
    expect(raiseFloating(raised, "window1")).toBe(raised);
    expect(raiseFloating(raised, "nothing")).toBe(raised);
    const closed = closeFloating(raised, "window2");
    expect(closed.floating.map((f) => f.id)).toEqual(["window1"]);
    expect(panelsOf(closed)).not.toContain("graph");
  });

  it("docks a panel along an area's edge at a fixed size", () => {
    // Across the main split's axis: the whole area is wrapped.
    let layout = dockToEdge(ide(), "console", mainArea, "bottom");
    let root = layout.root as Split;
    expect(root).toMatchObject({ direction: "column" });
    expect(root.children[1]).toMatchObject({ panels: ["console"], basis: edgeBasis.column });
    // Along it: the new group joins the split's ends.
    layout = dockToEdge(ide(), "console", mainArea, "left", 200);
    root = layout.root as Split;
    expect(root.children.map((c) => c.id)).toEqual(["group1", "left", "main"]);
    expect(root.children[0]!.basis).toBe(200);
    expect(root.sizes.reduce((a, b) => a + b)).toBeCloseTo(1);
    layout = dockToEdge(ide(), "console", mainArea, "right");
    expect((layout.root as Split).children.at(-1)!.basis).toBe(edgeBasis.row);
    // Into a window, and into an empty main area, where it fills it.
    const two = floatPanel(floatPanel(ide(), "console", rect), "search", rect);
    layout = dockToEdge(two, "graph", "window1", "top");
    expect(layout.floating[0]!.root).toMatchObject({ kind: "split", direction: "column" });
    expect(layout.floating[1]).toEqual(two.floating[1]);
    const empty = dockToEdge(
      { root: null, floating: [{ ...rect, id: "w", root: tabs("g", ["a", "b"]) }] },
      "a",
      mainArea,
      "left",
    );
    expect(empty.root).toEqual(tabs("group1", ["a"]));
    expect(dockToEdge(ide(), "nothing", mainArea, "left")).toEqual(ide());
  });

  it("keeps fixed sizes through splitting and tidying", () => {
    let layout = dockToEdge(ide(), "console", mainArea, "left", 300);
    // Beside a fixed group across its axis: the new split takes its size.
    layout = movePanel(layout, "scene", "group1", "bottom");
    const side = (layout.root as Split).children[0]!;
    expect(side).toMatchObject({ kind: "split", direction: "column", basis: 300 });
    expect((side as Split).children.every((c) => c.basis === undefined)).toBe(true);
    // Along its axis: the fixed size halves between the two.
    let along = dockToEdge(ide(), "console", mainArea, "left", 300);
    along = movePanel(along, "scene", "group1", "right");
    expect((along.root as Split).children.slice(0, 2).map((c) => c.basis)).toEqual([150, 150]);
    // A split left with one child hands it its fixed size.
    layout = removePanel(layout, "scene");
    expect((layout.root as Split).children[0]).toMatchObject({ id: "group1", basis: 300 });
    // A fixed split does not melt into its parent.
    const fixed = normalise(
      split("a", "row", [
        tabs("x", ["1"]),
        { ...split("b", "row", [tabs("y", ["2"]), tabs("z", ["3"])]), basis: 90 },
      ]),
    ) as Split;
    expect(fixed.children.map((c) => c.id)).toEqual(["x", "b"]);
  });

  it("resizes across a folded group: the open ones either side trade", () => {
    const stack = split(
      "stack",
      "column",
      [tabs("a", ["a"]), { ...tabs("b", ["b"]), folded: true }, tabs("c", ["c"])],
      [0.4, 0.2, 0.4],
    );
    const layout = resizeSplit({ root: stack, floating: [] }, "stack", 0, 100, 1000);
    const { sizes } = layout.root as Split;
    expect(sizes[1]).toBe(0.2);
    // The folded one's share is not drawn: 500 pixels each become 600 and 400.
    const open = sizes[0]! + sizes[2]!;
    expect([sizes[0]!, sizes[2]!].map((s) => Math.round((s / open) * 1000))).toEqual([600, 400]);
  });

  it("opens a folded group once nothing is beside it; in a row it stays folded", () => {
    const row = split("row", "row", [
      tabs("x", ["x"]),
      split("stack", "column", [{ ...tabs("a", ["a"]), folded: true }, tabs("b", ["b"])]),
    ]);
    const left = removePanel({ root: row, floating: [] }, "b");
    expect(groupOf(left, "a")?.folded).toBe(true);
    const alone = removePanel(
      {
        root: split("stack", "column", [{ ...tabs("a", ["a"]), folded: true }, tabs("b", ["b"])]),
        floating: [],
      },
      "b",
    );
    expect((alone.root as TabGroup).folded).toBeUndefined();
    const window = {
      id: "w",
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      root: split("stack", "column", [{ ...tabs("a", ["a"]), folded: true }, tabs("b", ["b"])]),
    };
    expect(
      (removePanel({ root: null, floating: [window] }, "b").floating[0]!.root as TabGroup).folded,
    ).toBeUndefined();
  });

  it("maximises a group in its row or column, and hands that to the strip opened beside it", () => {
    const down = toggleMaximizedGroup(ide(), "main", "column");
    expect(down).toMatchObject({ maximized: "main", maximizedIn: "column" });
    expect(toggleMaximizedGroup(down, "main", "column").maximized).toBeNull();
    // Asked for the whole, or with nothing more said, it is restored: one button both ways.
    expect(toggleMaximizedGroup(down, "main")).toEqual({ ...ide(), maximized: null });
    expect(toggleMaximizedGroup(down, "main", "row")).toMatchObject({ maximizedIn: "row" });
    // The button says as much before it is pressed.
    for (const now of [ide(), down, toggleMaximizedGroup(ide(), "main")])
      for (const along of [undefined, "row", "column"] as const) {
        const { maximized, maximizedIn } = toggleMaximizedGroup(now, "main", along);
        const extent = now.maximized ? (now.maximizedIn ?? "dock") : undefined;
        const after = maximized ? (maximizedIn ?? "dock") : undefined;
        expect(extentAfter(extent, along, true, true)).toBe(after);
      }
    const beside = groupOf(down, "console")!.id;
    expect(openGroup(down, beside)).toMatchObject({ maximized: beside, maximizedIn: "column" });
    // One open all the same is no strip.
    const side = groupOf(down, "explorer")!.id;
    expect(openGroup(down, side)).toBe(down);
    // Folded while maximised, it is a strip after, whatever it was before.
    const strip = toggleFoldedGroup(ide(), "main");
    for (const layout of [down, toggleMaximizedGroup(strip, "main")])
      expect(toggleFoldedGroup(layout, "main")).toEqual({ ...strip, maximized: null });
  });

  it("resizes a split by pixels: shares trade, fixed sizes take the change", () => {
    let layout = resizeSplit(ide(), "s2", 0, 100, 1000);
    const column = () => (layout.root as Split).children[1] as Split;
    expect(column().sizes[0]).toBeCloseTo(0.8);
    layout = resizeSplit(layout, "s2", 0, 1000, 1000);
    expect(column().sizes[1]).toBeCloseTo(minShare);
    layout = resizeSplit(layout, "s2", 0, -2000, 1000);
    expect(column().sizes[0]).toBeCloseTo(minShare);
    expect(resizeSplit(layout, "s2", 5, 10, 1000)).toEqual(layout);
    expect(resizeSplit(layout, "s2", 0, 10, 0)).toEqual(layout);
    expect(resizeSplit({ root: null, floating: [] }, "s2", 0, 10, 100).root).toBeNull();

    let fixed = dockToEdge(ide(), "console", mainArea, "left", 300);
    const id = (fixed.root as Split).id;
    const basis = () => (fixed.root as Split).children.map((c) => c.basis);
    fixed = resizeSplit(fixed, id, 0, 50, 1000);
    expect(basis()[0]).toBe(350);
    fixed = resizeSplit(fixed, id, 0, -1000, 1000);
    expect(basis()[0]).toBe(minBasis);
    // A fixed child after the boundary shrinks as it moves right.
    let right = dockToEdge(ide(), "console", mainArea, "right", 300);
    const rightId = (right.root as Split).id;
    right = resizeSplit(right, rightId, 1, 40, 1000);
    expect((right.root as Split).children[2]!.basis).toBe(260);
  });

  it("keeps nested panels' proportions when resized with Shift, and their pixels otherwise", () => {
    const nested = (): Layout => ({
      root: split(
        "outer",
        "row",
        [
          split(
            "inner",
            "row",
            [
              { ...tabs("a", ["a"]), basis: 100 },
              split("across", "column", [
                split("deep", "row", [{ ...tabs("b", ["b"]), basis: 200 }, tabs("c", ["c"])]),
                tabs("d", ["d"]),
              ]),
            ],
            [0.2, 0.8],
          ),
          tabs("e", ["e"]),
        ],
        [0.5, 0.5],
      ),
      floating: [],
    });
    const basisOf = (layout: Layout, group: string) => {
      const find = (node: DockNode): number | undefined =>
        node.kind === "tabs"
          ? node.id === group
            ? (node.basis as number)
            : undefined
          : node.children.reduce<number | undefined>((found, c) => found ?? find(c), undefined);
      return find(layout.root!);
    };
    // 500 → 750 pixels, along the row: a row inside a column scales too.
    const scaled = resizeSplit(nested(), "outer", 0, 250, 1000, { proportional: true });
    expect(basisOf(scaled, "a")).toBeCloseTo(150);
    expect(basisOf(scaled, "b")).toBeCloseTo(300);
    expect((scaled.root as Split).sizes[0]).toBeCloseTo(0.75);
    const plain = resizeSplit(nested(), "outer", 0, 250, 1000);
    expect(basisOf(plain, "a")).toBe(100);
    // A boundary at its limit moved nothing: nothing scales.
    const none = resizeSplit(nested(), "outer", 5, 250, 1000, { proportional: true });
    expect(none).toEqual(nested());
  });

  it("scales what a fixed child's change gives to the shared ones, and leaves other axes and the collapsed", () => {
    const layout: Layout = {
      root: split(
        "outer",
        "row",
        [
          {
            ...split("fixed", "row", [{ ...tabs("a", ["a"]), basis: 100 }, tabs("b", ["b"])]),
            basis: 400,
          },
          split("shared", "column", [{ ...tabs("c", ["c"]), basis: 60 }, tabs("d", ["d"])]),
          split("hidden", "row", [
            { ...tabs("e", ["e"]), basis: 30, collapsed: true },
            tabs("f", ["f"]),
          ]),
        ],
        [0, 0.5, 0.5],
      ),
      floating: [],
    };
    const after = resizeSplit(layout, "outer", 0, 100, 1000, { proportional: true }).root as Split;
    const fixed = after.children[0] as Split;
    expect(fixed.basis).toBe(500);
    expect(fixed.children[0]!.basis).toBeCloseTo(125);
    // Along the other axis, a column's fixed height is not this drag's.
    expect((after.children[1] as Split).children[0]!.basis).toBe(60);
    expect((after.children[2] as Split).children[0]!.basis).toBe(30);
  });

  it("takes a proportional resize of a child with no share without dividing by nothing", () => {
    const layout: Layout = {
      root: split(
        "outer",
        "row",
        [{ ...tabs("a", ["a"]), basis: 200 }, tabs("b", ["b"])],
        [0.5, 0],
      ),
      floating: [],
    };
    const after = resizeSplit(layout, "outer", 0, 50, 1000, { proportional: true }).root as Split;
    expect(after.children[0]!.basis).toBe(250);
    expect(after.sizes).toEqual([0.5, 0]);
    // A child beside the boundary's two keeps its pixels, so what is nested in it too.
    const three: Layout = {
      root: split(
        "row",
        "row",
        [
          tabs("c", ["c"]),
          tabs("d", ["d"]),
          split("kept", "row", [{ ...tabs("e", ["e"]), basis: 200 }, tabs("f", ["f"])]),
        ],
        [0.25, 0.25, 0.5],
      ),
      floating: [],
    };
    const moved = resizeSplit(three, "row", 0, 50, 1000, { proportional: true }).root as Split;
    expect((moved.children[2] as Split).children[0]!.basis).toBe(200);
  });

  it("finds the sidebar around a group: the innermost fixed-size node", () => {
    const layout = dockToEdge(ide(), "console", mainArea, "left", 300);
    expect(sidebarOf(layout, "group1")).toBe("group1");
    // A group inside a fixed split belongs to that split.
    const nested = movePanel(layout, "scene", "group1", "bottom");
    const side = (nested.root as Split).children[0]!.id;
    expect(sidebarOf(nested, "group1")).toBe(side);
    expect(sidebarOf(nested, "main")).toBeUndefined();
    expect(sidebarOf(nested, "nowhere")).toBeUndefined();
    const floating = floatPanel(ide(), "console", rect);
    expect(sidebarOf(floating, "group1")).toBeUndefined();
  });

  it("collapses a sidebar and opens it again, its size kept", () => {
    let layout = dockToEdge(ide(), "console", mainArea, "left", 300);
    layout = toggleCollapsedNode(layout, "group1");
    const side = () => (layout.root as Split).children[0]!;
    expect(side()).toMatchObject({ basis: 300, collapsed: true });
    layout = toggleCollapsedNode(layout, "group1");
    expect(side().collapsed).toBeUndefined();
    expect(side().basis).toBe(300);
    // Only fixed-size nodes fold.
    expect(toggleCollapsedNode(layout, "main")).toEqual(layout);
  });

  it("reveals a panel: active, and its collapsed sidebars open", () => {
    let layout = dockToEdge(ide(), "console", mainArea, "left", 300);
    layout = movePanel(layout, "scene", "group1", "center");
    layout = toggleCollapsedNode(layout, "group1");
    layout = revealPanel(layout, "console");
    expect(groupOf(layout, "console")?.active).toBe("console");
    expect((layout.root as Split).children[0]!.collapsed).toBeUndefined();
    expect(revealPanel(layout, "nothing")).toBe(layout);
    // An open sidebar is left as it is.
    expect(revealPanel(layout, "graph").root).toEqual(activate(layout, "graph").root);
    // A panel in a window: the main area's splits are passed over.
    const floating = floatPanel(ide(), "console", rect);
    expect(revealPanel(floating, "console")).toEqual(floating);
  });

  it("folds a group to its header and opens it again, kept when saved", () => {
    let layout = toggleFoldedGroup(ide(), "bottom");
    expect(groupOf(layout, "console")).toMatchObject({ folded: true });
    expect(takesNoRoom(groupOf(layout, "console")!)).toBe(true);
    expect(parseLayout(serializeLayout(layout), panelsOf(layout))).toEqual(layout);
    layout = toggleFoldedGroup(layout, "bottom");
    expect(groupOf(layout, "console")).toEqual(tabs("bottom", ["console"]));
    expect(takesNoRoom(groupOf(layout, "console")!)).toBe(false);
    // Revealing a panel in a folded group opens it; an open one is left as it is.
    const revealed = revealPanel(toggleFoldedGroup(ide(), "main"), "graph");
    expect(groupOf(revealed, "graph")).toEqual({
      ...tabs("main", ["scene", "graph"]),
      active: "graph",
    });
    expect(takesNoRoom((ide().root as Split).children[1]!)).toBe(false);
  });

  it("gives a folded group none of its split's room when a neighbour is resized with Shift", () => {
    const layout: Layout = {
      root: split(
        "outer",
        "row",
        [
          split("left", "column", [{ ...tabs("a", ["a"]), basis: 100 }, tabs("b", ["b"])]),
          split("right", "column", [
            { ...tabs("c", ["c"]), basis: 50, folded: true },
            { ...tabs("d", ["d"]), folded: true },
            tabs("e", ["e"]),
          ]),
        ],
        [0.5, 0.5],
      ),
      floating: [],
    };
    // Along the folded groups' own axis: their basis is no share of the change.
    const column = resizeSplit(layout, "right", 1, 100, 1000, { proportional: true }).root as Split;
    expect((column.children[1] as Split).children[0]!.basis).toBe(50);
  });

  it("keeps a collapsed sidebar collapsed when it stands in for its split", () => {
    let layout = dockToEdge(ide(), "console", mainArea, "left", 300);
    layout = movePanel(layout, "scene", "group1", "bottom");
    const side = (layout.root as Split).children[0]!.id;
    layout = toggleCollapsedNode(layout, side);
    layout = removePanel(layout, "scene");
    expect((layout.root as Split).children[0]).toMatchObject({
      id: "group1",
      basis: 300,
      collapsed: true,
    });
  });

  it("moves a tab along its group, stopping at the ends", () => {
    expect(groupOf(moveTab(ide(), "scene", 1), "scene")?.panels).toEqual(["graph", "scene"]);
    expect(groupOf(moveTab(ide(), "scene", -5), "scene")?.panels).toEqual(["scene", "graph"]);
  });

  it("steps from group to group around every area", () => {
    const layout = floatPanel(ide(), "search", rect);
    expect(nextGroup(layout, "left")).toBe("main");
    expect(nextGroup(layout, "group1")).toBe("left");
    expect(nextGroup(layout, "left", -1)).toBe("group1");
    expect(nextGroup(layout, "nowhere")).toBeUndefined();
  });

  it("maximises a main-area group, and puts it back", () => {
    let layout = toggleMaximizedGroup(ide(), "main");
    expect(layout.maximized).toBe("main");
    expect(toggleMaximizedGroup(layout, "main").maximized).toBeNull();
    // Only main-area groups; a window is already on its own.
    const floating = floatPanel(ide(), "console", rect);
    expect(toggleMaximizedGroup(floating, "group1")).toBe(floating);
    // Tidying forgets a maximised group that is gone, and keeps one that is not.
    layout = removePanel(removePanel(layout, "scene"), "graph");
    expect(layout.maximized).toBeUndefined();
    expect(removePanel(toggleMaximizedGroup(ide(), "main"), "console").maximized).toBe("main");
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

  it("saves and loads, keeping only known panels", () => {
    const layout = toggleMaximizedGroup(floatPanel(ide(), "console", rect), "main");
    const text = serializeLayout(layout);
    expect(JSON.parse(text).version).toBe(layoutVersion);
    expect(parseLayout(text, panelsOf(layout))).toEqual(layout);
    // A panel the app no longer has is dropped; the tab beside it shows.
    const fewer = parseLayout(text, ["explorer", "search", "graph", "console"])!;
    expect(groupOf(fewer, "graph")).toMatchObject({ panels: ["graph"], active: "graph" });
    expect(parseLayout(text, [])).toEqual({ root: null, floating: [] });
  });

  it("reads version 1, where a window held one tab group", () => {
    const old = JSON.stringify({
      root: tabs("main", ["scene"]),
      floating: [{ ...rect, group: tabs("g", ["console"]) }],
    });
    expect(parseLayout(old, ["scene", "console"])).toEqual({
      root: tabs("main", ["scene"]),
      floating: [{ ...rect, id: "window1", root: tabs("g", ["console"]) }],
    });
  });

  it("refuses what is not a layout", () => {
    const valid = { root: null, floating: [] };
    const bad = [
      "not json",
      "1",
      JSON.stringify({ root: null }),
      JSON.stringify({ root: { id: "x", kind: "tabs" }, floating: [] }),
      JSON.stringify({ root: { kind: "tabs", panels: [], active: "" }, floating: [] }),
      JSON.stringify({ root: { id: "x", kind: "tabs", panels: [1], active: "" }, floating: [] }),
      JSON.stringify({ root: { ...tabs("x", []), basis: "wide" }, floating: [] }),
      JSON.stringify({ root: { ...tabs("x", []), collapsed: "yes" }, floating: [] }),
      JSON.stringify({ root: { ...tabs("x", []), folded: "yes" }, floating: [] }),
      JSON.stringify({
        root: { id: "s", kind: "split", direction: "up", children: [], sizes: [] },
        floating: [],
      }),
      JSON.stringify({
        root: { ...split("s", "row", [tabs("x", ["a"])]), sizes: [] },
        floating: [],
      }),
      JSON.stringify({
        root: { ...split("s", "row", [tabs("x", ["a"])]), sizes: ["1"] },
        floating: [],
      }),
      JSON.stringify({
        root: { ...split("s", "row", []), children: [{}], sizes: [1] },
        floating: [],
      }),
      JSON.stringify({ ...valid, floating: [null] }),
      JSON.stringify({ ...valid, floating: [{ x: 0, y: 0, width: 1 }] }),
      JSON.stringify({ ...valid, version: 2, floating: [{ ...rect, id: "w", root: {} }] }),
    ];
    for (const text of bad) expect(parseLayout(text, ["a"])).toBeNull();
    expect(parseLayout(JSON.stringify({ ...valid, version: 2 }), [])).toEqual(valid);
  });
});

describe("a line between two shared panes beside a fixed one", () => {
  /** Pixels of the two shared panes: what the fixed one leaves of 1000, by their shares. */
  const shared = (layout: Layout) => {
    const { sizes } = layout.root as Split;
    const total = sizes[1]! + sizes[2]!;
    return [sizes[1]!, sizes[2]!].map((size) => Math.round((size / total) * 800));
  };
  it("follows the pointer, whatever share the fixed one has", () => {
    const layout: Layout = {
      root: split("all", "row", [
        { ...tabs("side", ["tree"]), basis: 200 },
        tabs("a", ["view"]),
        tabs("b", ["code"]),
      ]),
      floating: [],
    };
    expect(shared(layout)).toEqual([400, 400]);
    expect(shared(resizeSplit(layout, "all", 1, 100, 1000))).toEqual([500, 300]);
  });
  it("a split left with its fixed panes only keeps shares that are numbers", () => {
    const layout: Layout = {
      root: split(
        "all",
        "row",
        [
          { ...tabs("side", ["tree"]), basis: 200 },
          tabs("main", ["view"]),
          { ...tabs("right", ["props"]), basis: 200 },
        ],
        [0, 1, 0],
      ),
      floating: [],
    };
    expect((removePanel(layout, "view").root as Split).sizes).toEqual([0.5, 0.5]);
  });
});

it("a panel revealed in a folded group maximised to the whole dock is in sight, the group still maximised", () => {
  const layout: Layout = {
    root: split("all", "row", [tabs("main", ["view"]), tabs("below", ["log", "other"])]),
    floating: [],
  };
  const maximised = toggleMaximizedGroup(toggleFoldedGroup(layout, "below"), "below");
  const revealed = revealPanel(maximised, "other");
  expect(panelsInSight(revealed)).toEqual(["other"]);
  expect(revealed.maximized).toBe("below");
});
