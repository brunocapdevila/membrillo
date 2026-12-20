import { describe, expect, it } from "vite-plus/test";
import {
  activate,
  type DockNode,
  type Layout,
  linkedIn,
  resizeSplit,
  split,
  type Split,
  tabs,
  toggleCollapsedNode,
  toggleFoldedGroup,
  toggleMaximizedGroup,
} from "../../src/workbench/dock.ts";
import { layoutFrom } from "../../src/workbench/dock-rig.ts";
import { panelsInSight, roomsOf } from "../../src/workbench/dock-rooms.ts";
import { movedBy, partTracksOf, sharingLines, tracksOf } from "../../src/workbench/dock-tracks.ts";

describe("the panels in sight", () => {
  const layout: Layout = {
    root: split("all", "row", [
      { ...tabs("side", ["tree", "notes"]), basis: 200 },
      split("right", "column", [tabs("main", ["view", "code"], "code"), tabs("below", ["log"])]),
    ]),
    floating: [{ id: "window", x: 0, y: 0, width: 200, height: 200, root: tabs("w", ["stats"]) }],
  };
  it("are each group's active one, the windows' too", () => {
    expect(panelsInSight(layout)).toEqual(["tree", "code", "log", "stats"]);
    expect(panelsInSight(activate(layout, "view"))).toContain("view");
  });
  it("are none of a group folded, nor of a sidebar or a whole split collapsed away", () => {
    expect(panelsInSight(toggleFoldedGroup(layout, "below"))).toEqual(["tree", "code", "stats"]);
    expect(panelsInSight(toggleCollapsedNode(layout, "side"))).toEqual(["code", "log", "stats"]);
    const { root } = layout as { root: Split };
    const away = {
      ...root,
      children: [root.children[0]!, { ...root.children[1]!, collapsed: true }],
    };
    expect(panelsInSight({ ...layout, root: away })).toEqual(["tree", "stats"]);
  });
  it("are a maximised group's, folded or not, and the windows'", () => {
    const folded = toggleFoldedGroup(layout, "below");
    expect(panelsInSight(toggleMaximizedGroup(folded, "below"))).toEqual(["log", "stats"]);
    expect(panelsInSight({ ...layout, maximized: "gone" })).toEqual(panelsInSight(layout));
  });
  it("are none of an empty layout", () => {
    expect(panelsInSight({ root: null, floating: [] })).toEqual([]);
  });
});

const sizes = { gap: "4px", strip: "28px" };
const each = (...names: string[]) => Object.fromEntries(names.map((name) => [name, [name]]));
const side = layoutFrom({ template: `"side main" / 16rem 1fr` }, each("side", "main"));
const drawn = (layout: Layout) => {
  const root = layout.root as Split;
  return tracksOf(root, roomsOf(root, layout), sizes).join(" ");
};

describe("a split's tracks", () => {
  it("are its fixed sizes, and shares of the rest", () => {
    expect(drawn(side)).toBe("minmax(0px, 16rem) 4px minmax(0px, 100fr)");
    const three = layoutFrom({ template: `"a b c" / 1fr 200px 3fr` }, each("a", "b", "c"));
    expect(drawn(three)).toBe("minmax(0px, 25fr) 4px minmax(0px, 200px) 4px minmax(0px, 75fr)");
  });
  it("go to a strip, to nothing or to the whole in the unit they were in", () => {
    expect(drawn(toggleFoldedGroup(side, "side"))).toBe("minmax(0px, 28px) 4px minmax(0px, 100fr)");
    expect(drawn(toggleCollapsedNode(side, "side"))).toBe(
      "minmax(0px, 0px) 0px minmax(0px, 100fr)",
    );
    expect(drawn(toggleMaximizedGroup(side, "side"))).toBe(
      "minmax(0px, 100%) 0px minmax(0px, 0fr)",
    );
    expect(drawn(toggleMaximizedGroup(side, "main"))).toBe(
      "minmax(0px, 0px) 0px minmax(0px, 100fr)",
    );
    // Nothing shared is open: the fixed one takes its room.
    expect(drawn(toggleFoldedGroup(side, "main"))).toBe("minmax(0px, 100%) 4px minmax(28px, 0fr)");
  });
  it("keep one gap between two panes when one between them has no room", () => {
    const three = layoutFrom({ template: `"a b c" / 1fr 200px 1fr` }, each("a", "b", "c"));
    expect(drawn(toggleCollapsedNode(three, "b"))).toBe(
      "minmax(0px, 50fr) 0px minmax(0px, 0px) 4px minmax(0px, 50fr)",
    );
  });
  it("fill the split in proportion when all are fixed, and a line there still follows the pointer", () => {
    const fixed = layoutFrom({ template: `"a b" / 10rem 30rem` }, each("a", "b"));
    expect(drawn(fixed)).toBe("minmax(0px, 25%) 4px minmax(0px, 75%)");
    // 250 and 750 pixels of 1000, then 350 and 650.
    expect(drawn(resizeSplit(fixed, "a+b", 0, 100, 1000))).toBe(
      "minmax(0px, 35%) 4px minmax(0px, 65%)",
    );
  });
  it("are as tall as their content for the parts of one page, a split taking the rest", () => {
    const parts = split("parts", "column", [
      tabs("a", ["a"]),
      { ...tabs("b", ["b"]), folded: true },
      split("pair", "row", [tabs("c", ["c"]), tabs("d", ["d"])]),
    ]);
    expect(partTracksOf(parts, roomsOf(parts))).toEqual([
      "minmax(0px, auto)",
      "0px",
      "auto",
      "0px",
      "minmax(0px, 1fr)",
    ]);
    expect(partTracksOf(parts, roomsOf(parts, { maximized: "b" }))).toEqual([
      "minmax(0px, 0px)",
      "0px",
      "minmax(0px, 1fr)",
      "0px",
      "minmax(0px, 0px)",
    ]);
  });
});

it("a line moves the open panes either side of it", () => {
  const root = split("all", "column", [
    tabs("a", ["a"]),
    { ...tabs("b", ["b"]), folded: true },
    tabs("c", ["c"]),
    { ...tabs("d", ["d"]), folded: true },
  ]);
  const at = (index: number) => movedBy(root, roomsOf(root), index);
  expect([at(0), at(1), at(2)]).toEqual([0, 0, undefined]);
});

describe("linked splits", () => {
  const four = layoutFrom({ template: `"a b" "c d" 12rem` }, each("a", "b", "c", "d"));
  const root = (layout: Layout) => layout.root as Split;
  const bottoms = (layout: Layout) =>
    root(layout).children.map((column) => (column as Split).children[1]!.basis);
  it("move their lines together, from either", () => {
    expect(sharingLines(root(four), roomsOf(root(four)))).toHaveLength(2);
    expect(bottoms(resizeSplit(four, "a+c", 0, -16, 600))).toEqual(["13rem", "13rem"]);
    expect(bottoms(resizeSplit(four, "b+d", 0, 16, 600))).toEqual(["11rem", "11rem"]);
  });
  it("are at rest while a pane of theirs is folded, or they are not cut alike", () => {
    const folded = toggleFoldedGroup(four, "c");
    expect(linkedIn(root(folded))).toEqual([]);
    expect(bottoms(resizeSplit(folded, "b+d", 0, 16, 600))).toEqual(["12rem", "11rem"]);
    const behind = roomsOf(root(four), { maximized: "a" });
    expect(sharingLines(root(four), behind)).toEqual([]);
    const [left, right] = root(four).children as [Split, Split];
    const more: DockNode = { ...right, children: [...right.children, tabs("e", ["e"])] };
    expect(linkedIn({ ...root(four), children: [left, more] })).toEqual([]);
  });
  it("leave a column cut in two since to itself", () => {
    const cut = split("cut", "column", [tabs("x", ["x"]), tabs("y", ["y"])], [0.3, 0.7]);
    const with3: Layout = {
      ...four,
      root: { ...root(four), children: [cut, ...root(four).children], sizes: [1, 1, 1] },
    };
    const after = root(resizeSplit(with3, "a+c", 0, 16, 600)).children[0] as Split;
    expect(after.sizes).toEqual([0.3, 0.7]);
  });
});
