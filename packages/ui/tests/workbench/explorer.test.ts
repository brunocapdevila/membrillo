import { describe, expect, it } from "vite-plus/test";
import {
  foldersTo,
  groupRows,
  back,
  carriedOf,
  canGoBack,
  canGoForward,
  crumbsOf,
  entriesAt,
  forward,
  go,
  here,
  layoutOf,
  matches,
  found,
  kindsOf,
  parentOf,
  type Place,
  type Resource,
  startAt,
  tidy,
  titleOf,
  treeOf,
} from "../../src/workbench/explorer.ts";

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
    expect(found({ key: "a", name: "Studio", location: "x", folder: "" }, "melidrome")).toBe(false);
    expect(
      found(
        { key: "a", name: "Studio", location: "x", folder: "", searchWords: "melidrome" },
        "melidrome stu",
      ),
    ).toBe(true);
  });

  it("filtered everywhere, are the matching resources of every location, from any place", () => {
    const all = [
      { key: "b", name: "Studio", location: "apps", folder: "melidrome" },
      { key: "a", name: "Studio guide", location: "guides", folder: "melidrome" },
      { key: "c", name: "Hive", location: "demos", folder: "genome" },
    ];
    const here = { kind: "folder", location: "demos", folder: "" } as const;
    const names = (filter: string, everywhere: boolean) =>
      entriesAt(all, here, { favorites: [], recent: [] }, filter, everywhere).map((entry) =>
        entry.kind === "resource" ? entry.resource.key : entry.folder,
      );
    expect(names("studio", true)).toEqual(["b", "a"]);
    expect(names("studio", false)).toEqual([]);
    expect(names("", true)).toEqual(["genome"]);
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

describe("the folders to unfold", () => {
  it("are each folder from the tree's top down to the one asked, or none when not under it", () => {
    expect(foldersTo("", "a/b")).toEqual(["a", "a/b"]);
    expect(foldersTo("a", "a/b/c")).toEqual(["a/b", "a/b/c"]);
    expect(foldersTo("/a/", "a//b")).toEqual(["a/b"]);
    expect(foldersTo("a", "a")).toEqual([]);
    expect(foldersTo("", "")).toEqual([]);
    expect(foldersTo("a", "ab")).toBeUndefined();
    expect(foldersTo("a/b", "a")).toBeUndefined();
  });
});

describe("how a place is drawn", () => {
  it("keeps a folder in tree mode; other places use grid rows", () => {
    expect(layoutOf("tree", top)).toBe("tree");
    expect(layoutOf("tree", { kind: "favorites" })).toBe("grid");
    expect(layoutOf("list", { kind: "recent" })).toBe("list");
    expect(layoutOf("grid", top)).toBe("grid");
  });
});

describe("groupRows", () => {
  const of = (key: string, kind?: string) =>
    ({ kind: "resource", resource: { ...resource(key), kind } }) as const;
  const folder = { kind: "folder", location: "library", folder: "a", name: "a" } as const;
  const entries = [
    of("fire", "Effect"),
    folder,
    of("dot", "Texture"),
    of("snow", "Effect"),
    of("x"),
  ];

  it("puts folders first, then each kind under its heading, in the order its first one comes", () => {
    expect(groupRows(entries, new Set())).toEqual([
      folder,
      { kind: "group", name: "Effect", count: 2, folded: false },
      of("fire", "Effect"),
      of("snow", "Effect"),
      { kind: "group", name: "Texture", count: 1, folded: false },
      of("dot", "Texture"),
      { kind: "group", name: "Other", count: 1, folded: false },
      of("x"),
    ]);
  });

  it("keeps a folded kind's heading, its count, and none of its rows", () => {
    expect(groupRows(entries, new Set(["Effect"])).slice(0, 3)).toEqual([
      folder,
      { kind: "group", name: "Effect", count: 2, folded: true },
      { kind: "group", name: "Texture", count: 1, folded: false },
    ]);
  });
});

describe("resources carried by another", () => {
  const scene: Resource = {
    key: "scene",
    name: "Room",
    location: "library",
    folder: "rooms",
    kind: "Scene",
  };
  const light: Resource = {
    key: "scene#light",
    name: "Baked light",
    location: "library",
    folder: "rooms",
    kind: "Baked light",
    within: "scene",
  };
  const lost: Resource = { ...light, key: "gone#light", name: "Old light", within: "gone" };
  const all = [light, scene, lost, resource("Attic", "rooms")];
  const rooms: Place = { kind: "folder", location: "library", folder: "rooms" };

  it("shows a carried one under its carrier, once it is unfolded; one whose carrier is gone as any", () => {
    expect(names(entriesAt(all, rooms, shelf))).toEqual(["Attic", "gone#light", "scene"]);
    expect(names(entriesAt(all, rooms, shelf, "", false, new Set(["scene"])))).toEqual([
      "Attic",
      "gone#light",
      "scene",
      "scene#light",
    ]);
    // Found by the filter, it is listed as any.
    expect(names(entriesAt(all, rooms, shelf, "light"))).toEqual(["scene#light", "gone#light"]);
    expect(carriedOf(all)).toEqual(new Map([["scene", [light]]]));
  });

  it("leaves it out of the tree's folders, and lists it in its carrier's kind, uncounted", () => {
    expect(treeOf(all, "library", "rooms").resources.map((one) => one.key)).toEqual([
      "Attic",
      "gone#light",
      "scene",
    ]);
    const unfolded = entriesAt([scene, light], rooms, shelf, "", false, new Set(["scene"]));
    expect(groupRows(unfolded, new Set(), carriedOf([scene, light]))).toEqual([
      { kind: "group", name: "Scene", count: 1, folded: false },
      { kind: "resource", resource: scene },
      { kind: "resource", resource: light },
    ]);
  });
});

describe("the kinds the filter keeps", () => {
  const kinded = [
    { ...resource("Forest", "worlds"), kind: "Scene" },
    { ...resource("Crate", "props"), kind: "Prefab" },
    { ...resource("Barrel", "props/old"), kind: "Prefab" },
    resource("Notes"),
  ];
  it("are the kinds there are, by name, with their counts; none of no kind", () => {
    expect(kindsOf(kinded)).toEqual([
      { kind: "Prefab", count: 2 },
      { kind: "Scene", count: 1 },
    ]);
  });
  it("keep only resources of those kinds, from every folder under the place, as words do", () => {
    expect(names(entriesAt(kinded, top, shelf, "", false, undefined, ["Prefab"]))).toEqual([
      "Barrel",
      "Crate",
    ]);
    expect(names(entriesAt(kinded, top, shelf, "cr", false, undefined, ["Prefab"]))).toEqual([
      "Crate",
    ]);
    expect(names(entriesAt(kinded, top, shelf, "", false, undefined, ["Prefab", "Scene"]))).toEqual(
      ["Barrel", "Crate", "Forest"],
    );
  });
  it("with none, keep every resource: the place's folders and resources as unfiltered", () => {
    expect(names(entriesAt(kinded, top, shelf, "", false, undefined, []))).toEqual([
      "props/",
      "worlds/",
      "Notes",
    ]);
  });
});
