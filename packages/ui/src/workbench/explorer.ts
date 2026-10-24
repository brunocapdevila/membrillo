/**
 * A resource explorer's model: a simplified Finder over an app's resources.
 * Resources sit in locations (a library, templates), in folders by `/`;
 * the explorer goes to a place (a folder of a location, the favorites, the
 * recent), back and forward through where it went, and shows a place's
 * entries (its folders, then its resources, by name), or, filtered, every
 * resource under it whose name has the filter's words. The app says what
 * is starred and recent (its shelf), by resource key.
 */

export interface Resource {
  /** Unique across locations: what favorites and recents name. */
  key: string;
  name: string;
  /** The location it is in. */
  location: string;
  /** Its folder in the location: `/`-separated, `""` at the top. */
  folder: string;
  /** What it is, shown in the list (`Effect`, `Template`). */
  kind?: string;
  /** When it was last changed (ms since 1970). */
  modified?: number;
}

export interface ExplorerLocation {
  id: string;
  label: string;
}

export type Place =
  | { kind: "favorites" }
  | { kind: "recent" }
  | { kind: "folder"; location: string; folder: string };

export type ExplorerView = "grid" | "list" | "tree";

export type Entry<R extends Resource = Resource> =
  | { kind: "folder"; location: string; folder: string; name: string }
  | { kind: "resource"; resource: R };

/** What the app's shelf says, by resource key. */
export interface ShelfState {
  favorites: readonly string[];
  recent: readonly string[];
}

/** Where the explorer went (never nowhere), and where in that it is. */
export interface Travels {
  places: readonly [Place, ...Place[]];
  at: number;
}

export const samePlace = (a: Place, b: Place) =>
  a.kind === b.kind &&
  (a.kind !== "folder" ||
    (b.kind === "folder" && a.location === b.location && a.folder === b.folder));

export const startAt = (place: Place): Travels => ({ places: [place], at: 0 });

/** Where in its places it is: an `at` past either end (a travels made by hand) is the nearest end. */
const indexOf = (travels: Travels) => Math.max(0, Math.min(travels.at, travels.places.length - 1));

/** Where it is (there always is a place: the index is kept within them). */
export const here = (travels: Travels): Place => travels.places[indexOf(travels)] as Place;

/** Goes to `place`: what was ahead is forgotten; going where it is changes nothing. */
export const go = (travels: Travels, place: Place): Travels =>
  samePlace(here(travels), place)
    ? travels
    : {
        places: [travels.places[0], ...travels.places.slice(1, indexOf(travels) + 1), place],
        at: indexOf(travels) + 1,
      };

export const canGoBack = (travels: Travels) => travels.at > 0;
export const canGoForward = (travels: Travels) => travels.at < travels.places.length - 1;
export const back = (travels: Travels): Travels =>
  canGoBack(travels) ? { ...travels, at: travels.at - 1 } : travels;
export const forward = (travels: Travels): Travels =>
  canGoForward(travels) ? { ...travels, at: travels.at + 1 } : travels;

/** A folder as written, made tidy: no empty names ("/hot", "a//b", "x/" are "hot", "a/b", "x"). */
export const tidy = (folder: string) => folder.split("/").filter(Boolean).join("/");

/** A resource's folder, tidy. */
const folderOf = (resource: Resource) => tidy(resource.folder);

/** The folder holding `folder` (the top's is the top). */
export const parentOf = (folder: string) => tidy(folder).split("/").slice(0, -1).join("/");

/** Whether `folder` is `within` or under it. */
const under = (folder: string, within: string) =>
  within === "" || folder === within || folder.startsWith(`${within}/`);

/**
 * Names in order: numbers by value, case and accents aside, the same on
 * every machine (one locale, not the host's).
 */
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const byName = (a: { name: string }, b: { name: string }) => collator.compare(a.name, b.name);

/** Text as the filter reads it: lower case, accents aside ("Étincelles" is "etincelles"). */
const folded = (text: string) =>
  text
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Whether `name` has every word of `filter`, case and accents aside, as the order sees them. */
export const matches = (name: string, filter: string) => {
  const plain = folded(name);
  return folded(filter)
    .split(/\s+/)
    .every((word) => plain.includes(word));
};

export type FolderEntry = Extract<Entry, { kind: "folder" }>;

/** The folders right inside `folder` of `location`, by name: those its resources are in. */
export const foldersIn = (
  resources: readonly Resource[],
  location: string,
  folder: string,
): FolderEntry[] => {
  const within = tidy(folder);
  const names = new Set<string>();
  for (const resource of resources) {
    const at = folderOf(resource);
    if (resource.location !== location || at === within || !under(at, within)) continue;
    const rest = within === "" ? at : at.slice(within.length + 1);
    names.add(rest.split("/")[0] as string);
  }
  return [...names]
    .map((name) => ({
      kind: "folder" as const,
      location,
      folder: within === "" ? name : `${within}/${name}`,
      name,
    }))
    .sort(byName);
};

/** The resources right in `folder` of `location`, by name. */
export const resourcesIn = <R extends Resource>(
  resources: readonly R[],
  location: string,
  folder: string,
): R[] =>
  resources
    .filter((resource) => resource.location === location && folderOf(resource) === tidy(folder))
    .sort(byName);

/** The resources `keys` name, in their order, each once (a shelf may name one twice). */
const byKeys = <R extends Resource>(resources: readonly R[], keys: readonly string[]) => {
  const found = new Map(resources.map((resource) => [resource.key, resource]));
  return [...new Set(keys)].flatMap((key) => {
    const resource = found.get(key);
    return resource ? [resource] : [];
  });
};

/**
 * What `place` shows: its folders then its resources by name (favorites in
 * the order starred, recent the last opened first); filtered, only the
 * resources whose names match, from every folder under it.
 */
export const entriesAt = <R extends Resource>(
  resources: readonly R[],
  place: Place,
  shelf: ShelfState,
  filter = "",
): Entry<R>[] => {
  const wanted = filter.trim();
  const shown = (list: readonly R[]): Entry<R>[] =>
    list
      .filter((resource) => matches(resource.name, wanted))
      .map((resource) => ({ kind: "resource", resource }));
  if (place.kind === "favorites") return shown(byKeys(resources, shelf.favorites));
  if (place.kind === "recent") return shown(byKeys(resources, shelf.recent));
  const { location } = place;
  const folder = tidy(place.folder);
  if (wanted)
    return shown(
      resources
        .filter((resource) => resource.location === location && under(folderOf(resource), folder))
        .sort(byName),
    );
  return [
    ...foldersIn(resources, location, folder),
    ...shown(resourcesIn(resources, location, folder)),
  ];
};

export interface Crumb {
  label: string;
  place: Place;
}

/** The path to `place`: its location, then each folder down to it. */
export const crumbsOf = (place: Place, locations: readonly ExplorerLocation[]): Crumb[] => {
  if (place.kind === "favorites") return [{ label: "Favorites", place }];
  if (place.kind === "recent") return [{ label: "Recent", place }];
  const { location } = place;
  const folder = tidy(place.folder);
  const label = locations.find((one) => one.id === location)?.label ?? location;
  const crumbs: Crumb[] = [{ label, place: { kind: "folder", location, folder: "" } }];
  if (folder === "") return crumbs;
  folder.split("/").forEach((name, at, names) =>
    crumbs.push({
      label: name,
      place: { kind: "folder", location, folder: names.slice(0, at + 1).join("/") },
    }),
  );
  return crumbs;
};

/** A place's name, for its heading. */
export const titleOf = (place: Place, locations: readonly ExplorerLocation[]) =>
  (crumbsOf(place, locations).at(-1) as Crumb).label;

export interface TreeFolder<R extends Resource = Resource> {
  name: string;
  folder: string;
  folders: TreeFolder<R>[];
  resources: R[];
}

/**
 * `folder` of `location` as a tree: its folders (each a tree), then its
 * resources, by name. The resources are gone through once, each put in its
 * folder as the tree is grown, then every folder sorted.
 */
export const treeOf = <R extends Resource>(
  resources: readonly R[],
  location: string,
  folder: string,
): TreeFolder<R> => {
  const top = tidy(folder);
  const root: TreeFolder<R> = {
    name: top.split("/").at(-1) as string,
    folder: top,
    folders: [],
    resources: [],
  };
  const made = new Map<string, TreeFolder<R>>([[top, root]]);
  /** The tree's folder at `path` (under the top), made with those above it if need be. */
  const at = (path: string): TreeFolder<R> => {
    const known = made.get(path);
    if (known) return known;
    const above = at(parentOf(path));
    const name = path.split("/").at(-1) as string;
    const child: TreeFolder<R> = { name, folder: path, folders: [], resources: [] };
    above.folders.push(child);
    made.set(path, child);
    return child;
  };
  for (const resource of resources) {
    const path = folderOf(resource);
    if (resource.location === location && under(path, top)) at(path).resources.push(resource);
  }
  for (const one of made.values()) {
    one.folders.sort(byName);
    one.resources.sort(byName);
  }
  return root;
};

/** What a place is drawn as: a tree only for a folder, not filtered; else the grid. */
export const layoutOf = (view: ExplorerView, place: Place, filter: string): ExplorerView =>
  view === "tree" ? (place.kind === "folder" && filter.trim() === "" ? "tree" : "grid") : view;

/**
 * Where an arrow key moves the choice among `count` entries laid `across`
 * to a row (1 in a list or tree): from nothing, to the first; never past
 * either end.
 */
export const moveChoice = (
  at: number,
  count: number,
  key: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight",
  across: number,
) => {
  if (at < 0) return 0;
  const step = { ArrowUp: -across, ArrowDown: across, ArrowLeft: -1, ArrowRight: 1 }[key];
  return Math.max(0, Math.min(count - 1, at + step));
};

/** A row of a tree as the arrows see it: how deep, and if a folder, whether it is unfolded. */
export interface TreeRow {
  depth: number;
  /** A folder's key among the unfolded; none for a resource. */
  fold?: string;
  open?: boolean;
}

/** What ← or → does in a tree: choose another row, fold or unfold one, or nothing. */
export type TreeArrow =
  | { kind: "choose"; at: number }
  | { kind: "fold"; fold: string; open: boolean }
  | { kind: "none" };

/**
 * ← and → in a tree, as the WAI-ARIA tree pattern has them: → unfolds a
 * folded folder, or goes to an unfolded one's first row; ← folds an
 * unfolded folder, or goes to the folder a row is in.
 */
export const treeArrow = (
  rows: readonly TreeRow[],
  at: number,
  key: "ArrowLeft" | "ArrowRight",
): TreeArrow => {
  const row = rows[at];
  if (!row) return { kind: "none" };
  if (key === "ArrowRight") {
    if (row.fold === undefined) return { kind: "none" };
    if (!row.open) return { kind: "fold", fold: row.fold, open: true };
    return (rows[at + 1]?.depth ?? -1) > row.depth
      ? { kind: "choose", at: at + 1 }
      : { kind: "none" };
  }
  if (row.fold !== undefined && row.open) return { kind: "fold", fold: row.fold, open: false };
  for (let above = at - 1; above >= 0; above--)
    if ((rows[above] as TreeRow).depth < row.depth) return { kind: "choose", at: above };
  return { kind: "none" };
};
