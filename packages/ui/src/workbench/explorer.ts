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
  /** Short guidance about the resource, shown with its name. */
  description?: string;
  /** When it was last changed (ms since 1970). */
  modified?: number;
  /** Other words the filter finds it by, besides its name (its project, say). */
  searchWords?: string;
  /**
   * The key of the resource that carries this one, where it is part of another (a scene's baked
   * light, a song's instrument): shown under it, behind its chevron, in its location and folder.
   * One whose carrier is not among the resources is shown as any other.
   */
  within?: string;
}

/** What unfolds: the keys of the resources whose carried ones are shown. */
export interface Unfolded {
  has(key: string): boolean;
}
const noneUnfolded: Unfolded = { has: () => false };

/**
 * The resources each one carries (`within`), by its key, by name: only those whose carriers lead
 * to one carried by none among them (a cycle of carriers is no carrying: each is shown as any).
 */
export const carriedOf = <R extends Resource>(resources: readonly R[]): Map<string, R[]> => {
  const byKey = new Map(resources.map((resource) => [resource.key, resource]));
  /** Whether its carriers, up from it, end at one carried by none, never coming round again. */
  const rooted = (resource: R) => {
    const met = new Set<string>();
    for (let at: R | undefined = resource; at?.within !== undefined; at = byKey.get(at.within)) {
      if (met.has(at.key)) return false;
      met.add(at.key);
    }
    return true;
  };
  const carried = new Map<string, R[]>();
  for (const resource of resources) {
    const { within } = resource;
    if (within === undefined || !byKey.has(within) || !rooted(resource)) continue;
    const list = carried.get(within);
    if (list) list.push(resource);
    else carried.set(within, [resource]);
  }
  for (const list of carried.values()) list.sort(byName);
  return carried;
};

/** Every resource but those shown under their carrier. */
const ownOnly = <R extends Resource>(resources: readonly R[], carried: Map<string, R[]>) => {
  if (carried.size === 0) return resources;
  const under = new Set([...carried.values()].flat());
  return resources.filter((resource) => !under.has(resource));
};

/** A resource, then what it carries when it is unfolded, each the same way down. */
export const carriedRows = <R extends Resource>(
  resource: R,
  carried: ReadonlyMap<string, readonly R[]>,
  unfolded: Unfolded,
): Entry<R>[] => [
  { kind: "resource", resource },
  ...(unfolded.has(resource.key) ? (carried.get(resource.key) ?? []) : []).flatMap((one) =>
    carriedRows(one, carried, unfolded),
  ),
];

/** The entries, each unfolded carrier's resources right after it, down every level. */
const withCarried = <R extends Resource>(
  entries: Entry<R>[],
  carried: Map<string, R[]>,
  unfolded: Unfolded,
): Entry<R>[] =>
  carried.size === 0
    ? entries
    : entries.flatMap((entry) =>
        entry.kind === "resource" ? carriedRows(entry.resource, carried, unfolded) : [entry],
      );

export interface ExplorerLocation {
  id: string;
  label: string;
  /** How many it holds, said beside it in the sidebar. */
  count?: number;
}

export type Place =
  | { kind: "favorites" }
  | { kind: "recent" }
  | { kind: "folder"; location: string; folder: string };

/** Open view ids: consumers register their own visualizations through the composer. */
export type ExplorerView = string;

/** A browser's place and presentation, suitable for restoring after it is closed. */
export interface ExplorerSession {
  place: Place;
  view: ExplorerView;
  chosen?: string;
  filter: string;
  /** The kinds the filter keeps (`Resource.kind`), every kind when none. */
  kinds?: readonly string[];
  expanded: string[];
  scrollTop: number;
  selection?: readonly string[];
  viewState?: Readonly<Record<string, { version: number; value: unknown }>>;
}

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

/** Whether the filter's words are in a resource's name or the other words it is found by. */
export const found = (resource: Resource, filter: string) =>
  matches(`${resource.name} ${resource.searchWords ?? ""}`, filter);

/** Whether a resource is of one of `kinds`; with none, every resource is. */
export const ofKinds = (resource: Resource, kinds: readonly string[]) =>
  kinds.length === 0 || kinds.includes(resource.kind ?? "");

/** Whether something filters: words typed, or kinds chosen. */
export const filtering = (filter: string, kinds: readonly string[] = []) =>
  filter.trim() !== "" || kinds.length > 0;

/** A kind the filter offers: its name, how many resources are of it. */
export interface KindChoice {
  kind: string;
  count: number;
}

/** The kinds of `resources`, by name, each with its count; those of no kind left out. */
export const kindsOf = (resources: readonly Resource[]): KindChoice[] => {
  const counts = new Map<string, number>();
  for (const resource of resources)
    if (resource.kind) counts.set(resource.kind, (counts.get(resource.kind) ?? 0) + 1);
  return [...counts]
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => a.kind.localeCompare(b.kind));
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
 * the order starred, recent the last opened first); filtered (words, or
 * kinds), only the resources that match, from every folder under it.
 */
export const entriesAt = <R extends Resource>(
  resources: readonly R[],
  place: Place,
  shelf: ShelfState,
  filter = "",
  /** Filtering looks in every location, from wherever the explorer is. */
  everywhere = false,
  /** The carriers whose resources are shown under them, in a folder unfiltered: none by default. */
  unfolded: Unfolded = noneUnfolded,
  /** The kinds kept: every kind when none. */
  kinds: readonly string[] = [],
): Entry<R>[] => {
  const wanted = filtering(filter, kinds);
  const text = filter.trim();
  const shown = (list: readonly R[]): Entry<R>[] =>
    list
      .filter((resource) => found(resource, text) && ofKinds(resource, kinds))
      .map((resource) => ({ kind: "resource", resource }));
  if (wanted && everywhere) return shown(resources.toSorted(byName));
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
  // Unfiltered, a carried resource is under its carrier; found by the filter, it is in the list as any.
  const carried = carriedOf(resources);
  return [
    ...foldersIn(resources, location, folder),
    ...withCarried(
      shown(resourcesIn(ownOnly(resources, carried), location, folder)),
      carried,
      unfolded,
    ),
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
  /** What is under its carrier, out of the folders: every carried one by default, none while filtering. */
  carried: Map<string, R[]> = carriedOf(resources),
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
  for (const resource of ownOnly(resources, carried)) {
    const path = folderOf(resource);
    if (resource.location === location && under(path, top)) at(path).resources.push(resource);
  }
  for (const one of made.values()) {
    one.folders.sort(byName);
    one.resources.sort(byName);
  }
  return root;
};

/**
 * The folders to unfold, from `within` down, for `folder` to show in a tree
 * of `within`: each one under `within` to `folder` itself (none when they
 * are the same); undefined when `folder` is not under `within`.
 */
export const foldersTo = (within: string, folder: string): string[] | undefined => {
  const top = tidy(within);
  const to = tidy(folder);
  if (!under(to, top)) return undefined;
  const below = (top === "" ? to : to.slice(top.length)).split("/").filter(Boolean);
  return below.map((_, at) => [...(top === "" ? [] : [top]), ...below.slice(0, at + 1)].join("/"));
};

/** What a place is drawn as: folders keep their tree presentation while filtering. */
export const layoutOf = (view: ExplorerView, place: Place): ExplorerView =>
  view === "tree" ? (place.kind === "folder" ? "tree" : "grid") : view;

/** A kind's heading in a grouped list: its name, how many it holds, whether it is folded. */
export interface GroupHeading {
  kind: "group";
  name: string;
  count: number;
  folded: boolean;
}

/**
 * A list's rows grouped by kind: folders first, under no heading, then each kind's heading in
 * the order its first resource comes, its resources after it unless it is folded.
 */
export function groupRows<R extends Resource>(
  entries: readonly Entry<R>[],
  folded: ReadonlySet<string>,
  /** What is listed under its carrier (`carriedOf`): none by default, each listed as any. */
  carried: ReadonlyMap<string, readonly R[]> = new Map(),
): (Entry<R> | GroupHeading)[] {
  const kinds = new Map<string, { rows: Entry<R>[]; count: number }>();
  const folders: Entry<R>[] = [];
  /** The kind each resource is listed under: a carried one under its carrier's, right after it, not counted. */
  const listedAs = new Map<string, string>();
  for (const entry of entries) {
    if (entry.kind === "folder") {
      folders.push(entry);
      continue;
    }
    const { within } = entry.resource;
    const under = within !== undefined && carried.get(within)?.includes(entry.resource);
    const carrier = under ? listedAs.get(within) : undefined;
    const name = carrier ?? entry.resource.kind ?? "Other";
    listedAs.set(entry.resource.key, name);
    const kind = kinds.get(name) ?? { rows: [], count: 0 };
    kind.rows.push(entry);
    if (carrier === undefined) kind.count++;
    kinds.set(name, kind);
  }
  return [
    ...folders,
    ...[...kinds].flatMap(([name, { rows, count }]) => [
      { kind: "group" as const, name, count, folded: folded.has(name) },
      ...(folded.has(name) ? [] : rows),
    ]),
  ];
}
