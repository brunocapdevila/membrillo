import { describe, expect, it } from "vite-plus/test";
import {
  back,
  canGoBack,
  canGoForward,
  crumbsOf,
  entriesAt,
  forward,
  go,
  here,
  layoutOf,
  matches,
  moveChoice,
  parentOf,
  type Place,
  type Resource,
  startAt,
  tidy,
  titleOf,
  treeArrow,
  treeOf,
} from "../src/explorer.ts";

const resource = (key: string, folder = "", location = "library"): Resource => ({
  key,
  name: key,
  location,
  folder,
});
const resources = [
  resource("Fire", "hot"),
  resource("Embers", "hot/small"),
  resource("Snow"),
  resource("Rain 10"),
  resource("Rain 9"),
  resource("Sparks", "hot"),
  resource("Fire", "", "templates"),
];
// Two resources may share a name: keys are what differ.
resources[6] = { ...resources[6]!, key: "template/Fire" };
const top: Place = { kind: "folder", location: "library", folder: "" };
const hot: Place = { kind: "folder", location: "library", folder: "hot" };
const shelf = { favorites: ["Snow", "gone", "Fire"], recent: ["template/Fire", "Snow"] };
const names = (entries: ReturnType<typeof entriesAt>) =>
  entries.map((entry) => (entry.kind === "folder" ? `${entry.name}/` : `${entry.resource.key}`));

describe("the explorer's travels", () => {
  it("goes, back and forward, forgetting what was ahead", () => {
    let travels = startAt(top);
    expect(canGoBack(travels)).toBe(false);
    expect(back(travels)).toBe(travels);
    travels = go(travels, hot);
    expect(go(travels, { ...hot })).toBe(travels);
    travels = go(travels, { kind: "favorites" });
    travels = back(back(travels));
    expect(here(travels)).toEqual(top);
    expect(canGoForward(travels)).toBe(true);
    travels = forward(travels);
    expect(here(travels)).toEqual(hot);
    travels = go(travels, { kind: "recent" });
    expect(canGoForward(travels)).toBe(false);
    expect(forward(travels)).toBe(travels);
    expect(travels.places.length).toBe(3);
    expect(go(travels, { kind: "favorites" }).at).toBe(3);
  });
});

describe("a place's entries", () => {
  it("are its folders then its resources, by name, numbers in order", () => {
    expect(names(entriesAt(resources, top, shelf))).toEqual(["hot/", "Rain 9", "Rain 10", "Snow"]);
    expect(names(entriesAt(resources, hot, shelf))).toEqual(["small/", "Fire", "Sparks"]);
    expect(names(entriesAt(resources, { ...hot, folder: "hot/small" }, shelf))).toEqual(["Embers"]);
    expect(
      names(entriesAt(resources, { kind: "folder", location: "templates", folder: "" }, shelf)),
    ).toEqual(["template/Fire"]);
  });

  it("filtered, are the matching resources from every folder under it", () => {
    expect(names(entriesAt(resources, top, shelf, " fi "))).toEqual(["Fire"]);
    expect(names(entriesAt(resources, top, shelf, "rain 1"))).toEqual(["Rain 10"]);
    expect(names(entriesAt(resources, hot, shelf, "e"))).toEqual(["Embers", "Fire"]);
    expect(matches("Magic sparkles", "SPARK mag")).toBe(true);
    expect(matches("Magic sparkles", "spark fire")).toBe(false);
  });

  it("are the favorites as starred and the recent as opened, those still there", () => {
    expect(names(entriesAt(resources, { kind: "favorites" }, shelf))).toEqual(["Snow", "Fire"]);
    expect(names(entriesAt(resources, { kind: "recent" }, shelf))).toEqual([
      "template/Fire",
      "Snow",
    ]);
    expect(names(entriesAt(resources, { kind: "recent" }, shelf, "sn"))).toEqual(["Snow"]);
  });
});

describe("a place's path", () => {
  const locations = [{ id: "library", label: "Library" }];

  it("is its location, then each folder down to it", () => {
    expect(crumbsOf({ ...hot, folder: "hot/small" }, locations)).toEqual([
      { label: "Library", place: top },
      { label: "hot", place: hot },
      { label: "small", place: { ...hot, folder: "hot/small" } },
    ]);
    expect(crumbsOf(top, locations)).toEqual([{ label: "Library", place: top }]);
    expect(titleOf(hot, locations)).toBe("hot");
    expect(titleOf({ kind: "favorites" }, locations)).toBe("Favorites");
    expect(titleOf({ kind: "recent" }, locations)).toBe("Recent");
    // A location it does not know: by its id.
    expect(titleOf({ kind: "folder", location: "elsewhere", folder: "" }, locations)).toBe(
      "elsewhere",
    );
    expect(parentOf("hot/small")).toBe("hot");
    expect(parentOf("hot")).toBe("");
  });
});

describe("a folder's tree", () => {
  it("has its folders as trees, then its resources", () => {
    const tree = treeOf(resources, "library", "");
    expect(tree.name).toBe("");
    expect(tree.resources.map((one) => one.key)).toEqual(["Rain 9", "Rain 10", "Snow"]);
    const [hotTree] = tree.folders;
    expect(hotTree).toMatchObject({ name: "hot", folder: "hot" });
    expect(hotTree?.resources.map((one) => one.key)).toEqual(["Fire", "Sparks"]);
    expect(hotTree?.folders[0]).toMatchObject({ name: "small", folder: "hot/small" });
    expect(hotTree?.folders[0]?.resources.map((one) => one.key)).toEqual(["Embers"]);
  });
});

describe("what the review found", () => {
  it("reads folders with empty names as tidy ones, and never grows a tree into itself", () => {
    const untidy = [resource("A", "/hot"), resource("B", "a//b"), resource("C", "x/")];
    expect(tidy("/a//b/")).toBe("a/b");
    expect(names(entriesAt(untidy, top, shelf))).toEqual(["a/", "hot/", "x/"]);
    expect(names(entriesAt(untidy, { ...top, folder: "/hot" }, shelf))).toEqual(["A"]);
    const tree = treeOf(untidy, "library", "");
    expect(tree.folders.map((one) => one.folder)).toEqual(["a", "hot", "x"]);
    expect(tree.folders[0]?.folders[0]).toMatchObject({ folder: "a/b", name: "b" });
    expect(tree.folders[0]?.folders[0]?.resources.map((one) => one.key)).toEqual(["B"]);
    expect(crumbsOf({ ...top, folder: "/a//b/" }, []).map((one) => one.label)).toEqual([
      "library",
      "a",
      "b",
    ]);
    expect(parentOf("a//b/")).toBe("a");
  });

  it("lists a resource once however often the shelf names it", () => {
    expect(
      names(entriesAt(resources, { kind: "recent" }, { favorites: [], recent: ["Snow", "Snow"] })),
    ).toEqual(["Snow"]);
  });

  it("finds a name whatever its accents, as the order sorts it", () => {
    expect(matches("Étincelles", "etin")).toBe(true);
    expect(matches("Etincelles", "ÉTIN")).toBe(true);
    expect(matches("Niño", "nino")).toBe(true);
  });

  it("reads a travels whose place is past its end as being at the nearest end", () => {
    const travels = { places: [top, hot] as const, at: 7 };
    expect(here(travels)).toEqual(hot);
    expect(here({ ...travels, at: -2 })).toEqual(top);
    // Going from there: on from the nearest end.
    expect(go(travels, { kind: "recent" })).toEqual({
      places: [top, hot, { kind: "recent" }],
      at: 2,
    });
  });

  it("grows a tree under a folder, its name the folder's last", () => {
    const tree = treeOf(resources, "library", "hot");
    expect(tree).toMatchObject({ name: "hot", folder: "hot" });
    expect(tree.folders.map((one) => one.name)).toEqual(["small"]);
    expect(tree.resources.map((one) => one.key)).toEqual(["Fire", "Sparks"]);
  });
});

describe("how a place is drawn", () => {
  it("is a tree only for a folder not filtered: else the grid, as the arrows read it", () => {
    expect(layoutOf("tree", top, "")).toBe("tree");
    expect(layoutOf("tree", top, " fi")).toBe("grid");
    expect(layoutOf("tree", { kind: "favorites" }, "")).toBe("grid");
    expect(layoutOf("list", { kind: "recent" }, "x")).toBe("list");
    expect(layoutOf("grid", top, "")).toBe("grid");
  });

  it("moves the choice by a row in a grid, by one in a list, never past either end", () => {
    expect(moveChoice(-1, 9, "ArrowDown", 4)).toBe(0);
    expect(moveChoice(1, 9, "ArrowDown", 4)).toBe(5);
    expect(moveChoice(5, 9, "ArrowDown", 4)).toBe(8);
    expect(moveChoice(5, 9, "ArrowUp", 4)).toBe(1);
    expect(moveChoice(1, 9, "ArrowUp", 4)).toBe(0);
    expect(moveChoice(3, 9, "ArrowRight", 4)).toBe(4);
    expect(moveChoice(0, 9, "ArrowLeft", 1)).toBe(0);
    expect(moveChoice(2, 3, "ArrowDown", 1)).toBe(2);
  });
});

describe("the tree's arrows", () => {
  // hot (open) > small (folded), Fire; then Snow at the top.
  const rows = [
    { depth: 0, fold: "l/hot", open: true },
    { depth: 1, fold: "l/hot/small", open: false },
    { depth: 1 },
    { depth: 0 },
    { depth: 0, fold: "l/empty", open: true },
  ];

  it("→ unfolds a folded folder, then goes to its first row; nothing on a resource", () => {
    expect(treeArrow(rows, 1, "ArrowRight")).toEqual({
      kind: "fold",
      fold: "l/hot/small",
      open: true,
    });
    expect(treeArrow(rows, 0, "ArrowRight")).toEqual({ kind: "choose", at: 1 });
    expect(treeArrow(rows, 2, "ArrowRight")).toEqual({ kind: "none" });
    // Unfolded with nothing in it: nowhere to go.
    expect(treeArrow(rows, 4, "ArrowRight")).toEqual({ kind: "none" });
  });

  it("← folds an unfolded folder, or goes to the folder a row is in; nothing at the top", () => {
    expect(treeArrow(rows, 0, "ArrowLeft")).toEqual({ kind: "fold", fold: "l/hot", open: false });
    expect(treeArrow(rows, 2, "ArrowLeft")).toEqual({ kind: "choose", at: 0 });
    expect(treeArrow(rows, 1, "ArrowLeft")).toEqual({ kind: "choose", at: 0 });
    expect(treeArrow(rows, 3, "ArrowLeft")).toEqual({ kind: "none" });
    expect(treeArrow(rows, 9, "ArrowLeft")).toEqual({ kind: "none" });
  });
});
