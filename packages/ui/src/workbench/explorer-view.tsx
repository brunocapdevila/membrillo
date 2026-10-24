/**
 * The resource explorer: a simplified Finder over an app's resources (the
 * model is `explorer.ts`). A top bar (back, forward, the path, the view,
 * a filter), a sidebar (favorites, recent, the locations), the place's
 * entries as a grid, a list or a tree, and a foot that opens the one
 * chosen. A click chooses, a double click or Enter opens (a folder: goes
 * in); the arrows move the choice (← and → fold, unfold and go up and
 * down a tree); ⌘[ and ⌘] go back and forward, ⌘↑ to the folder above;
 * ⌘D (or the foot's Star) stars the one chosen, ⌘⌫ deletes it where the
 * app lets it. It shows what it is given and says what was asked: the app
 * keeps the resources, their pictures and its shelf.
 */
import { Button, Dialog, Modal, SearchField, Toggle, ToggleGroup } from "membrillo-ui";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import * as css from "./explorer.css.ts";
import {
  back,
  canGoBack,
  canGoForward,
  crumbsOf,
  type Entry,
  entriesAt,
  type ExplorerLocation,
  type ExplorerView,
  forward,
  go,
  here,
  layoutOf,
  moveChoice,
  parentOf,
  type Place,
  type Resource,
  samePlace,
  type ShelfState,
  startAt,
  type Travels,
  treeArrow,
  type TreeFolder,
  treeOf,
} from "./explorer.ts";

export interface ResourceExplorerProps<R extends Resource> {
  resources: readonly R[];
  locations: readonly ExplorerLocation[];
  shelf: ShelfState;
  onToggleFavorite: (key: string) => void;
  onOpen: (resource: R) => void;
  onCancel?: () => void;
  /**
   * Deletes a resource (the app asks first, if it asks): offered in the foot
   * and by ⌘⌫ for those `canDelete` allows (all, by default).
   */
  onDelete?: (resource: R) => void;
  canDelete?: (resource: R) => boolean;
  /** What an empty place says, when the app has better words than the explorer's. */
  emptyMessage?: (place: Place) => string | undefined;
  /** A resource's picture (a URL), asked as it is shown; none while it is drawn. */
  pictureOf?: (resource: R) => string | undefined;
  /** Where it opens: the first location by default. */
  start?: Place;
  view?: ExplorerView;
  onViewChange?: (view: ExplorerView) => void;
  /** What the foot's button says: "Open" by default. */
  openLabel?: string;
}

const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const entryKey = (entry: Entry) =>
  entry.kind === "folder" ? `folder:${entry.location}/${entry.folder}` : entry.resource.key;

function Star({ on, name, toggle }: { on: boolean; name: string; toggle: () => void }) {
  return (
    // For the pointer: out of the tab order and hidden from assistive tech (an option or a
    // tree item holds no controls); the foot's Star button and ⌘D do it from the keyboard.
    <button
      type="button"
      className={css.star}
      tabIndex={-1}
      aria-hidden
      // For its look: starred, it takes the accent.
      aria-pressed={on}
      title={on ? `Unstar ${name}` : `Star ${name}`}
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {on ? "★" : "☆"}
    </button>
  );
}

export function ResourceExplorer<R extends Resource>({
  resources,
  locations,
  shelf,
  onToggleFavorite,
  onOpen,
  onCancel,
  onDelete,
  canDelete = () => true,
  emptyMessage = () => undefined,
  pictureOf,
  start,
  view: controlledView,
  onViewChange,
  openLabel = "Open",
}: ResourceExplorerProps<R>) {
  const first: Place =
    start ??
    (locations[0]
      ? { kind: "folder", location: locations[0].id, folder: "" }
      : { kind: "favorites" });
  const [travels, setTravels] = useState(() => startAt(first));
  const [ownView, setOwnView] = useState<ExplorerView>("grid");
  const view = controlledView ?? ownView;
  const setView = (next: ExplorerView) => {
    setOwnView(next);
    onViewChange?.(next);
  };
  const [filter, setFilter] = useState("");
  const [chosen, setChosen] = useState<string>();
  const main = useRef<HTMLDivElement>(null);
  const place = here(travels);
  const entries = useMemo(
    () => entriesAt(resources, place, shelf, filter),
    [resources, place, shelf, filter],
  );
  const layout = layoutOf(view, place, filter);
  const treeShown = layout === "tree";
  const tree = useMemo(
    () =>
      treeShown && place.kind === "folder" ? treeOf(resources, place.location, place.folder) : null,
    [treeShown, resources, place],
  );
  /** The tree's unfolded folders, by location and folder. */
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  /** What the arrows move through: the entries, or the tree's rows as unfolded. */
  const order = useMemo(
    () =>
      tree
        ? rowsOf(tree, place.kind === "folder" ? place.location : "", open, 0)
        : entries.map((entry) => ({ entry, depth: 0 })),
    [tree, entries, open, place],
  );
  const chosenEntry = order.find((row) => entryKey(row.entry) === chosen)?.entry;
  /** The choice, while it is shown: one folded away (or gone) leaves the first row the tab stop. */
  const shownChoice = chosenEntry ? chosen : undefined;
  /** Whether focus was on the entries when the place changed: then it goes to the new ones. */
  const refocus = useRef(false);

  /**
   * Goes somewhere: what was chosen and the filter are the place left's.
   * Going nowhere (the place it is, Back at the first) changes nothing.
   */
  const travel = (move: (travels: Travels) => Travels) => {
    const next = move(travels);
    if (next === travels) return;
    setTravels(next);
    if (samePlace(here(next), place)) return;
    refocus.current = main.current?.contains(document.activeElement) ?? false;
    setChosen(undefined);
    setFilter("");
  };
  const goTo = (next: Place) => travel((travels) => go(travels, next));
  const enter = (entry: Entry<R>) => {
    if (entry.kind === "folder")
      goTo({ kind: "folder", location: entry.location, folder: entry.folder });
    else onOpen(entry.resource);
  };
  useEffect(
    () => main.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus(),
    [chosen],
  );
  // Gone somewhere from the entries: focus on the new place's tab stop, not lost to the page.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    (main.current?.querySelector<HTMLElement>('[tabindex="0"]') ?? main.current)?.focus();
  }, [travels]);

  const onKeyDown = (event: KeyboardEvent) => {
    const mod = event.metaKey || event.ctrlKey;
    // A control's own keys (a star, a fold) are its own.
    const onControl = (event.target as HTMLElement).closest("button") !== null;
    // In the filter, ⌘[, ⌘] and ⌘↑ are the field's (⌘↑: the caret to the start).
    const inField = (event.target as HTMLElement).closest("input, textarea") !== null;
    if (inField) return;
    const deletable =
      onDelete && chosenEntry?.kind === "resource" && canDelete(chosenEntry.resource as R)
        ? (chosenEntry.resource as R)
        : undefined;
    if (mod && event.key === "[") travel(back);
    else if (
      mod &&
      event.key === "Backspace" &&
      deletable &&
      !onControl &&
      main.current?.contains(event.target as Node)
    ) {
      // The choice stays: deleted, it is gone from the entries; asked and kept, it is still there.
      onDelete?.(deletable);
    } else if (mod && event.key === "]") travel(forward);
    else if (mod && event.key === "ArrowUp" && place.kind === "folder" && place.folder !== "")
      goTo({ ...place, folder: parentOf(place.folder) });
    else if (
      !mod &&
      !onControl &&
      /^Arrow(Up|Down|Left|Right)$/.test(event.key) &&
      main.current?.contains(event.target as Node)
    ) {
      const key = event.key as "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
      const at = order.findIndex((row) => entryKey(row.entry) === shownChoice);
      if (treeShown && (key === "ArrowLeft" || key === "ArrowRight")) {
        const rows = order.map(({ entry, depth }) =>
          entry.kind === "folder"
            ? { depth, fold: foldKey(entry), open: open.has(foldKey(entry)) }
            : { depth },
        );
        const arrow = treeArrow(rows, at, key);
        if (arrow.kind === "fold") setOpen(toggled(open, arrow.fold, arrow.open));
        else if (arrow.kind === "choose") setChosen(entryKey((order[arrow.at] as Row<R>).entry));
      } else {
        const across = layout === "grid" ? columnsOf(main.current) : 1;
        const next = order[moveChoice(at, order.length, key, across)];
        if (next) setChosen(entryKey(next.entry));
      }
    } else if (
      mod &&
      event.key.toLowerCase() === "d" &&
      chosenEntry?.kind === "resource" &&
      main.current?.contains(event.target as Node)
    )
      onToggleFavorite(chosenEntry.resource.key);
    else if (
      event.key === "Enter" &&
      !onControl &&
      chosenEntry &&
      main.current?.contains(event.target as Node)
    )
      enter(chosenEntry as Entry<R>);
    else return;
    event.preventDefault();
  };

  const select = (entry: Entry<R>) => ({
    "aria-selected": entryKey(entry) === shownChoice,
    tabIndex:
      entryKey(entry) === shownChoice || (shownChoice === undefined && entry === order[0]?.entry)
        ? 0
        : -1,
    onClick: () => setChosen(entryKey(entry)),
    onDoubleClick: () => enter(entry),
  });
  const star = (resource: R) => (
    <Star
      on={shelf.favorites.includes(resource.key)}
      name={resource.name}
      toggle={() => onToggleFavorite(resource.key)}
    />
  );
  // A list's first column is for pictures and folders: none of either, no column.
  const pictured = pictureOf !== undefined || entries.some((entry) => entry.kind === "folder");
  const picture = (entry: Entry<R>, className: string) => {
    const url = entry.kind === "resource" ? pictureOf?.(entry.resource) : undefined;
    return url ? (
      <img className={className} src={url} alt="" />
    ) : (
      <span className={className} aria-hidden>
        {entry.kind === "folder" ? "📁" : entry.resource.name.slice(0, 1).toUpperCase()}
      </span>
    );
  };
  const nameOf = (entry: Entry<R>) => (entry.kind === "folder" ? entry.name : entry.resource.name);
  const filtered = filter.trim() !== "" || place.kind !== "folder";

  let body: ReactNode;
  if (order.length === 0)
    body = (
      <p className={css.empty}>
        {filter.trim()
          ? `Nothing here matches “${filter.trim()}”.`
          : (emptyMessage(place) ??
            (place.kind === "favorites"
              ? "Nothing starred yet: ☆ stars a resource."
              : place.kind === "recent"
                ? "Nothing opened yet."
                : "This folder is empty."))}
      </p>
    );
  else if (tree)
    body = (
      <div className={css.tree} role="tree" aria-label="Resources">
        {order.map(({ entry, depth }) => (
          <div
            key={entryKey(entry)}
            role="treeitem"
            aria-level={depth + 1}
            aria-expanded={entry.kind === "folder" ? open.has(foldKey(entry)) : undefined}
            className={css.treeRow}
            style={{ paddingInlineStart: `calc(${depth} * 1rem + 0.5rem)` }}
            {...select(entry as Entry<R>)}
          >
            {entry.kind === "folder" ? (
              <button
                type="button"
                className={css.twisty}
                tabIndex={-1}
                aria-label={
                  open.has(foldKey(entry)) ? `Fold ${entry.name}` : `Unfold ${entry.name}`
                }
                onClick={(event) => {
                  event.stopPropagation();
                  setOpen(toggled(open, foldKey(entry), !open.has(foldKey(entry))));
                }}
                // A quick second click folds back: it does not go into the folder.
                onDoubleClick={(event) => event.stopPropagation()}
              >
                {open.has(foldKey(entry)) ? "▾" : "▸"}
              </button>
            ) : (
              <span className={css.twisty} />
            )}
            {picture(entry as Entry<R>, css.thumb)}
            <span className={css.name}>{nameOf(entry as Entry<R>)}</span>
            {entry.kind === "resource" && star(entry.resource as R)}
          </div>
        ))}
      </div>
    );
  else if (layout === "list")
    body = (
      <table className={css.list} role="grid" aria-label="Resources">
        <thead>
          <tr>
            {pictured && <th className={css.listHead} />}
            <th className={css.listHead}>Name</th>
            <th className={css.listHead}>Kind</th>
            {filtered && <th className={css.listHead}>Where</th>}
            <th className={css.listHead}>Modified</th>
            <th className={css.listHead} />
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entryKey(entry)} className={css.listRow} {...select(entry)}>
              {pictured && <td className={css.cell}>{picture(entry, css.thumb)}</td>}
              <td className={css.cell}>{nameOf(entry)}</td>
              <td className={`${css.cell} ${css.muted}`}>
                {entry.kind === "folder" ? "Folder" : (entry.resource.kind ?? "")}
              </td>
              {filtered && (
                <td className={`${css.cell} ${css.muted}`}>
                  {entry.kind === "resource" ? whereOf(entry.resource, locations) : ""}
                </td>
              )}
              <td className={`${css.cell} ${css.muted}`}>
                {entry.kind === "resource" && entry.resource.modified !== undefined
                  ? when.format(entry.resource.modified)
                  : ""}
              </td>
              <td className={css.cell}>{entry.kind === "resource" && star(entry.resource)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  else
    body = (
      <div className={css.grid} role="listbox" aria-label="Resources">
        {entries.map((entry) => (
          <div key={entryKey(entry)} role="option" className={css.tile} {...select(entry)}>
            {picture(entry, css.picture)}
            <div className={css.tileFoot}>
              <span className={css.name} title={nameOf(entry)}>
                {nameOf(entry)}
              </span>
              {entry.kind === "resource" && star(entry.resource)}
            </div>
            {filtered && entry.kind === "resource" && (
              <span className={css.muted}>{whereOf(entry.resource, locations)}</span>
            )}
          </div>
        ))}
      </div>
    );

  const sidePlace = (target: Place, icon: string, label: string) => (
    <button
      key={label}
      type="button"
      className={css.place}
      aria-current={samePlace(place, target) || undefined}
      onClick={() => goTo(target)}
    >
      <span className={css.placeIcon} aria-hidden>
        {icon}
      </span>
      {label}
    </button>
  );

  return (
    // The keys are the explorer's own while focus is in it.
    <div className={css.explorer} onKeyDown={onKeyDown}>
      <div className={css.top}>
        <Button
          size="sm"
          intent="ghost"
          iconOnly
          aria-label="Back"
          isDisabled={!canGoBack(travels)}
          onPress={() => travel(back)}
        >
          ‹
        </Button>
        <Button
          size="sm"
          intent="ghost"
          iconOnly
          aria-label="Forward"
          isDisabled={!canGoForward(travels)}
          onPress={() => travel(forward)}
        >
          ›
        </Button>
        <nav className={css.crumbs} aria-label="Path">
          {crumbsOf(place, locations).map((crumb, at, all) => (
            <span key={at} className={css.crumb}>
              {at > 0 && <span className={css.crumbSep}>/</span>}
              <Button
                size="sm"
                intent="ghost"
                aria-current={at === all.length - 1 ? "location" : undefined}
                onPress={() => goTo(crumb.place)}
              >
                {crumb.label}
              </Button>
            </span>
          ))}
        </nav>
        <ToggleGroup
          aria-label="View"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[view]}
          onSelectionChange={(keys) => setView([...keys][0] as ExplorerView)}
        >
          <Toggle id="grid" iconOnly aria-label="Grid">
            ▦
          </Toggle>
          <Toggle id="list" iconOnly aria-label="List">
            ☰
          </Toggle>
          <Toggle id="tree" iconOnly aria-label="Tree">
            ⊢
          </Toggle>
        </ToggleGroup>
        <SearchField
          className={css.filter}
          aria-label="Filter"
          placeholder="Filter"
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setChosen(undefined);
          }}
        />
      </div>
      <nav className={css.side} aria-label="Places">
        {sidePlace({ kind: "favorites" }, "★", "Favorites")}
        {sidePlace({ kind: "recent" }, "◷", "Recent")}
        <div className={css.sideHeading}>Locations</div>
        {locations.map((location) =>
          sidePlace({ kind: "folder", location: location.id, folder: "" }, "▤", location.label),
        )}
      </nav>
      <div className={css.main} ref={main}>
        {body}
      </div>
      <div className={css.foot}>
        <span className={`${css.name} ${css.muted}`}>
          {chosenEntry
            ? nameOf(chosenEntry as Entry<R>)
            : `${order.length} item${order.length === 1 ? "" : "s"}`}
        </span>
        {chosenEntry?.kind === "resource" && (
          <Button
            size="sm"
            intent="ghost"
            aria-pressed={shelf.favorites.includes(chosenEntry.resource.key)}
            onPress={() => onToggleFavorite(chosenEntry.resource.key)}
          >
            {shelf.favorites.includes(chosenEntry.resource.key) ? "★ Starred" : "☆ Star"}
          </Button>
        )}
        {onDelete && chosenEntry?.kind === "resource" && canDelete(chosenEntry.resource as R) && (
          <Button size="sm" intent="ghost" onPress={() => onDelete(chosenEntry.resource as R)}>
            Delete
          </Button>
        )}
        {onCancel && (
          <Button size="sm" intent="ghost" onPress={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          size="sm"
          intent="primary"
          isDisabled={!chosenEntry}
          onPress={() => chosenEntry && enter(chosenEntry as Entry<R>)}
        >
          {chosenEntry?.kind === "folder" ? "Go in" : openLabel}
        </Button>
      </div>
    </div>
  );
}

/** Where a resource is: its location and folders, as the path shows them. */
const whereOf = (resource: Resource, locations: readonly ExplorerLocation[]) =>
  crumbsOf({ kind: "folder", location: resource.location, folder: resource.folder }, locations)
    .map((crumb) => crumb.label)
    .join(" / ");

/** A folder's key among the unfolded: its location's and its own. */
const foldKey = (entry: { location: string; folder: string }) =>
  `${entry.location}/${entry.folder}`;

const toggled = (set: ReadonlySet<string>, key: string, on: boolean) => {
  const next = new Set(set);
  if (on) next.add(key);
  else next.delete(key);
  return next;
};

/** A row the arrows move through: an entry, and how deep in the tree. */
interface Row<R extends Resource> {
  entry: Entry<R>;
  depth: number;
}

/** The tree's rows as unfolded: each folder, its insides when open, then the resources. */
function rowsOf<R extends Resource>(
  tree: TreeFolder<R>,
  location: string,
  open: ReadonlySet<string>,
  depth: number,
): Row<R>[] {
  return [
    ...tree.folders.flatMap((folder) => [
      {
        entry: { kind: "folder" as const, location, folder: folder.folder, name: folder.name },
        depth,
      },
      ...(open.has(foldKey({ location, folder: folder.folder }))
        ? rowsOf(folder, location, open, depth + 1)
        : []),
    ]),
    ...tree.resources.map((resource) => ({
      entry: { kind: "resource" as const, resource },
      depth,
    })),
  ];
}

/** How many tiles a grid's row holds, from where they are laid out. */
const columnsOf = (main: HTMLElement) => {
  const tiles = [...main.querySelectorAll<HTMLElement>('[role="option"]')];
  const top = tiles[0]?.offsetTop;
  return Math.max(1, tiles.filter((tile) => tile.offsetTop === top).length);
};

/** The explorer in a modal dialog, as an app's Open… shows it; Cancel and Escape close it. */
export function ResourceExplorerDialog<R extends Resource>({
  isOpen,
  onClose,
  title = "Open",
  ...props
}: Omit<ResourceExplorerProps<R>, "onCancel"> & {
  isOpen: boolean;
  onClose: () => void;
  /** What the dialog is called, for assistive tech. */
  title?: string;
}) {
  return (
    <Modal
      className={css.explorerModal}
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
    >
      <Dialog aria-label={title} style={{ outline: "none" }}>
        <ResourceExplorer {...props} onCancel={onClose} />
      </Dialog>
    </Modal>
  );
}
