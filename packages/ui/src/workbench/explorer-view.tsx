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
 * keeps the resources, their pictures and its shelf. A dialog's size by
 * default (`ResourceExplorerDialog`); `fill` fits it to a dock panel, where
 * `places={false}` drops the sidebar, `onChoose` follows the choice and
 * `selected` chooses one for it.
 */
import {
  Button,
  Dialog,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Modal,
  Popover,
  SearchField,
  Toggle,
  ToggleGroup,
} from "membrillo-ui";
import {
  Button as AriaButton,
  Cell,
  Column,
  DropZone,
  GridList,
  GridListItem,
  type Key,
  Row,
  type Selection,
  Table,
  TableBody,
  TableHeader,
  ToggleButton,
  Tree,
  TreeItem,
  TreeItemContent,
  useDragAndDrop,
} from "react-aria-components";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as css from "./explorer.css.ts";
import {
  FoldChevron,
  FolderIcon,
  GridIcon,
  ListIcon,
  LocationIcon,
  PlacesIcon,
  TreeIcon,
} from "./icons.tsx";
import {
  back,
  canGoBack,
  canGoForward,
  crumbsOf,
  type Entry,
  entriesAt,
  type ExplorerLocation,
  type ExplorerView,
  type ExplorerSession,
  foldersTo,
  forward,
  go,
  here,
  layoutOf,
  matches,
  parentOf,
  type Place,
  type Resource,
  samePlace,
  type ShelfState,
  startAt,
  type Travels,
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
  onDeleteMany?: (resources: readonly R[]) => void;
  selectionMode?: "single" | "multiple";
  onSelectionChange?: (resources: readonly R[]) => void;
  /** Contextual actions for the current selection, such as auditioning a sound. */
  selectionActions?: (resources: readonly R[]) => ReactNode;
  onRename?: (resource: R) => void;
  onContextMenu?: (resources: readonly R[], position: { x: number; y: number }) => void;
  actionsOf?: (resource: R, selection: readonly R[]) => ReactNode;
  onMove?: (
    resources: readonly R[],
    destination: { location: string; folder: string },
  ) => void | Promise<void>;
  canMove?: (resource: R) => boolean;
  canDelete?: (resource: R) => boolean;
  /** What an empty place says, when the app has better words than the explorer's. */
  emptyMessage?: (place: Place) => string | undefined;
  /** A resource's picture (a URL), asked as it is shown; none while it is drawn. */
  pictureOf?: (resource: R) => string | undefined;
  /** Type icon used when no picture or interactive preview is available. */
  iconOf?: (resource: R) => ReactNode;
  /** An interactive thumbnail, such as a waveform with audition; compact in rows. */
  previewOf?: (resource: R, compact: boolean, actions: { focusResource: () => void }) => ReactNode;
  /**
   * More of a resource, the app's own: badges, a size, live numbers. Drawn
   * under its name on a tile and in a list's row, after it in a tree's.
   */
  detailOf?: (resource: R) => ReactNode;
  /** Where it opens: the first location by default. */
  start?: Place;
  /** Reports navigation, including Back and Forward, so a host can remember where to reopen. */
  onPlaceChange?: (place: Place) => void;
  /** Restores selection, filter, expanded folders and scroll as well as the place and view. */
  resume?: ExplorerSession;
  onSessionChange?: (session: ExplorerSession) => void;
  view?: ExplorerView;
  onViewChange?: (view: ExplorerView) => void;
  /** What the foot's button says: "Open" by default. */
  openLabel?: string;
  /** Focus the filter when this explorer mounts (dialogs enable this by default). */
  autoFocusFilter?: boolean;
  /**
   * Fills its container (a dock panel) instead of taking a dialog's size.
   * False by default.
   */
  fill?: boolean;
  /** Shows the sidebar of places (favorites, recent, the locations). True by default. */
  places?: boolean;
  /** A class for its root, after its own. */
  className?: string;
  /**
   * The chosen resource changed by hand: one clicked or reached with the
   * arrows, or none (unchosen, a folder chosen, the place or the filter
   * changed). Told once per change.
   */
  onChoose?: (resource: R | undefined) => void;
  /**
   * The chosen resource, by key: controlled, so pair it with `onChoose`. While
   * it is given and differs from the choice, the explorer goes to it (unfolds
   * the tree down to it, or goes to its folder, clearing a filter that hides
   * it), chooses it and scrolls it into sight; a key not among the resources
   * yet is chosen once it arrives. Hand choices go out through `onChoose`, for
   * the host to echo back. Unset, the explorer keeps its own choice.
   */
  selected?: string;
}

const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const entryKey = (entry: Entry) =>
  entry.kind === "folder" ? `folder:${entry.location}/${entry.folder}` : entry.resource.key;

/** Keeps a double click on a control from reaching its row (which would open it). */
const ownDoubleClick = (event: { stopPropagation: () => void }) => event.stopPropagation();

function useNarrowExplorer() {
  const [narrow, setNarrow] = useState(
    () => typeof matchMedia === "function" && matchMedia("(max-width: 40rem)").matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const query = matchMedia("(max-width: 40rem)");
    const changed = () => setNarrow(query.matches);
    query.addEventListener("change", changed);
    changed();
    return () => query.removeEventListener("change", changed);
  }, []);
  return narrow;
}

/**
 * A resource's star. In a list or a tree row, a control of the row, reached
 * by the arrows like the rest of it. On a grid's tile, for the pointer only:
 * react-aria moves through a tile's controls with Tab and keeps every key
 * there, so a star in the tab order would stop Tab and the explorer's keys
 * at every tile; ⌘D and the foot's Star do it from the keyboard.
 */
function Star({
  on,
  name,
  toggle,
  focusable,
}: {
  on: boolean;
  name: string;
  toggle: () => void;
  focusable: boolean;
}) {
  const label = on ? `Unstar ${name}` : `Star ${name}`;
  if (!focusable)
    return (
      <span
        className={css.star}
        aria-hidden
        aria-pressed={on}
        title={label}
        // The tile's press would choose it: the star's is its own.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          toggle();
        }}
        onDoubleClick={ownDoubleClick}
      >
        {on ? "★" : "☆"}
      </span>
    );
  return (
    <span onDoubleClick={ownDoubleClick} style={{ display: "contents" }}>
      <ToggleButton className={css.star} isSelected={on} onChange={toggle} aria-label={label}>
        {on ? "★" : "☆"}
      </ToggleButton>
    </span>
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
  onDeleteMany,
  selectionMode = "single",
  onSelectionChange,
  selectionActions,
  onRename,
  onContextMenu,
  actionsOf,
  onMove,
  canMove = () => true,
  canDelete = () => true,
  emptyMessage = () => undefined,
  pictureOf,
  iconOf,
  detailOf,
  previewOf,
  start,
  onPlaceChange,
  resume,
  onSessionChange,
  view: controlledView,
  onViewChange,
  openLabel = "Open",
  autoFocusFilter = false,
  fill = false,
  places: wantsPlaces = true,
  className,
  onChoose,
  selected,
}: ResourceExplorerProps<R>) {
  const narrow = useNarrowExplorer();
  const places = wantsPlaces && !narrow;
  const first: Place =
    resume?.place ??
    start ??
    (locations[0]
      ? { kind: "folder", location: locations[0].id, folder: "" }
      : { kind: "favorites" });
  const [travels, setTravels] = useState(() => startAt(first));
  const [ownView, setOwnView] = useState<ExplorerView>(resume?.view ?? "grid");
  const view = controlledView ?? ownView;
  const setView = (next: ExplorerView) => {
    // A tree can select descendants outside the current folder's direct children.
    // Reveal their folder in flat views without treating a layout change as a new choice.
    if (
      next !== "tree" &&
      filter.trim() === "" &&
      chosenEntry?.kind === "resource" &&
      place.kind === "folder"
    ) {
      const target: Place = {
        kind: "folder",
        location: chosenEntry.resource.location,
        folder: chosenEntry.resource.folder,
      };
      if (!samePlace(place, target)) {
        setTravels(go(travels, target));
        onPlaceChange?.(target);
        setScrollTop(0);
      }
    }
    reveal.current = chosen;
    setOwnView(next);
    onViewChange?.(next);
  };
  const [filter, setFilter] = useState(resume?.filter ?? "");
  const [chosen, setChosen] = useState<string | undefined>(resume?.chosen);
  const [chosenKeys, setChosenKeys] = useState<Set<Key>>(
    () => new Set(resume?.chosen ? [resume.chosen] : []),
  );
  const [scrollTop, setScrollTop] = useState(resume?.scrollTop ?? 0);
  const main = useRef<HTMLDivElement>(null);
  const place = here(travels);
  const entries = useMemo(
    () => entriesAt(resources, place, shelf, filter),
    [resources, place, shelf, filter],
  );
  const layout = layoutOf(view, place);
  const treeShown = layout === "tree";
  const tree = useMemo(
    () =>
      treeShown && place.kind === "folder"
        ? treeOf(
            resources.filter((resource) => matches(resource.name, filter)),
            place.location,
            place.folder,
          )
        : null,
    [treeShown, resources, place, filter],
  );
  /** The tree's unfolded folders, by their entries' keys. */
  const [open, setOpen] = useState<ReadonlySet<Key>>(() => new Set(resume?.expanded));
  const [searchCollapsed, setSearchCollapsed] = useState<ReadonlySet<Key>>(() => new Set());
  // Reveal matching descendants without changing the user's unfiltered expansion state.
  const expanded = useMemo(
    () =>
      tree && filter.trim() && place.kind === "folder"
        ? new Set(
            rowsOf(tree, place.location, "all")
              .filter((entry) => entry.kind === "folder")
              .map(entryKey)
              .filter((key) => !searchCollapsed.has(key)),
          )
        : open,
    [tree, filter, place, open, searchCollapsed],
  );
  /** What is shown: the entries, or the tree's rows as unfolded (what the foot counts). */
  const order = useMemo(
    () => (tree ? rowsOf(tree, place.kind === "folder" ? place.location : "", expanded) : entries),
    [tree, entries, expanded, place],
  );
  const byKey = useMemo(() => new Map(order.map((entry) => [entryKey(entry), entry])), [order]);
  /** The choice, while it is shown (one folded away, or gone, is no choice). */
  const chosenEntry = chosen === undefined ? undefined : byKey.get(chosen);
  const selectionKeys =
    selectionMode === "multiple" && chosenKeys.has(chosen ?? "")
      ? [...chosenKeys].filter((key) => byKey.has(String(key)))
      : chosenEntry
        ? [entryKey(chosenEntry)]
        : [];
  const selection = selectionKeys.flatMap((key) => {
    const entry = byKey.get(String(key));
    return entry?.kind === "resource" ? [entry.resource] : [];
  });
  const selectionFor = (resource: R) =>
    selection.some((item) => item.key === resource.key) ? selection : [resource];
  const contextMenu = (
    resource: R,
    event: { preventDefault(): void; clientX: number; clientY: number },
  ) => {
    if (!onContextMenu) return;
    event.preventDefault();
    const targets = selectionFor(resource);
    setChosen(resource.key);
    setChosenKeys(new Set(targets.map((item) => item.key)));
    tell(resource);
    onSelectionChange?.(targets);
    onContextMenu(targets, { x: event.clientX, y: event.clientY });
  };
  const dragType = "application/x-milundo-resource";
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: onMove
      ? (keys) =>
          [...keys].flatMap((key) => {
            const entry = byKey.get(String(key));
            return entry?.kind === "resource" && canMove(entry.resource)
              ? [{ [dragType]: entry.resource.key, "text/plain": entry.resource.name }]
              : [];
          })
      : undefined,
    acceptedDragTypes: [dragType],
    getDropOperation: (target) => {
      if (!onMove) return "cancel";
      if (target.type === "root") return place.kind === "folder" ? "move" : "cancel";
      return target.dropPosition === "on" && byKey.get(String(target.key))?.kind === "folder"
        ? "move"
        : "cancel";
    },
    onItemDrop: onMove
      ? async (event) => {
          const target = byKey.get(String(event.target.key));
          if (target?.kind !== "folder") return;
          const keys = await Promise.all(
            event.items.flatMap((item) =>
              item.kind === "text" && item.types.has(dragType) ? [item.getText(dragType)] : [],
            ),
          );
          const moving = resources.filter((item) => keys.includes(item.key) && canMove(item));
          if (moving.length) await onMove(moving, target);
        }
      : undefined,
    onRootDrop: onMove
      ? async (event) => {
          if (place.kind !== "folder") return;
          const keys = await Promise.all(
            event.items.flatMap((item) =>
              item.kind === "text" && item.types.has(dragType) ? [item.getText(dragType)] : [],
            ),
          );
          const moving = resources.filter((item) => keys.includes(item.key) && canMove(item));
          if (moving.length) await onMove(moving, place);
        }
      : undefined,
  });
  /** Whether focus was on the entries when the place changed: then it goes to the new ones. */
  const refocus = useRef(false);
  /** The resource `onChoose` last told, so it tells each change once. */
  const told = useRef<string | undefined>(resume?.chosen);
  /** Tells the host the resource now chosen by hand, or none, if that changed. */
  const tell = (resource: R | undefined) => {
    if (told.current === resource?.key) return;
    told.current = resource?.key;
    onChoose?.(resource);
  };

  useLayoutEffect(() => {
    if (main.current) main.current.scrollTop = scrollTop;
    // Collections arrive asynchronously; restore again when their rows become available.
    // The scroll handler owns changes made by the person.
  }, [order, view, scrollTop]);
  useEffect(() => {
    onSessionChange?.({ place, view, chosen, filter, expanded: [...open].map(String), scrollTop });
  }, [place, view, chosen, filter, open, scrollTop, onSessionChange]);

  /**
   * Goes somewhere: what was chosen and the filter are the place left's.
   * Going nowhere (the place it is, Back at the first) changes nothing.
   */
  const travel = (move: (travels: Travels) => Travels, fromEntries = false) => {
    const next = move(travels);
    if (next === travels) return;
    setTravels(next);
    if (samePlace(here(next), place)) return;
    onPlaceChange?.(here(next));
    // From the entries (a folder opened, or a key pressed on them), focus follows to the new ones.
    refocus.current = fromEntries || (main.current?.contains(document.activeElement) ?? false);
    setChosen(undefined);
    tell(undefined);
    setFilter("");
    setScrollTop(0);
  };
  const goTo = (next: Place, fromEntries = false) =>
    travel((travels) => go(travels, next), fromEntries);
  const enter = (entry: Entry<R>) => {
    if (entry.kind === "folder")
      goTo({ kind: "folder", location: entry.location, folder: entry.folder }, true);
    else onOpen(entry.resource);
  };
  // Gone somewhere from the entries: focus on the new place's chosen entry (one `selected` went
  // to) or its first, not lost to the page. Entries are the rows with aria-selected: the list's
  // header is a row too.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    (
      main.current?.querySelector<HTMLElement>('[role="row"][aria-selected="true"]') ??
      main.current?.querySelector<HTMLElement>('[role="row"][aria-selected]') ??
      main.current
    )?.focus();
  }, [travels]);

  // `selected`, controlled: while it differs from the choice, the explorer goes to it and chooses it.
  const reveal = useRef<string | undefined>(undefined);
  const resource = useMemo(
    () => (selected === undefined ? undefined : resources.find((one) => one.key === selected)),
    [selected, resources],
  );
  useEffect(() => {
    if (!resource || resource.key === chosen) return;
    const key = resource.key;
    reveal.current = key;
    told.current = key;
    if (!byKey.has(key)) {
      // Out of sight: no filter hides it, and the tree unfolds down to it or it goes to its folder.
      if (filter !== "") setFilter("");
      if (searchCollapsed.size > 0) setSearchCollapsed(new Set());
      const unfold =
        layout === "tree" && place.kind === "folder" && place.location === resource.location
          ? foldersTo(place.folder, resource.folder)
          : undefined;
      const folded = (unfold ?? [])
        .map((folder) => `folder:${resource.location}/${folder}`)
        .filter((folderKey) => !open.has(folderKey));
      if (folded.length > 0) setOpen(new Set([...open, ...folded]));
      else if (!unfold) {
        const next = go(travels, {
          kind: "folder",
          location: resource.location,
          folder: resource.folder,
        });
        if (next !== travels) {
          setTravels(next);
          onPlaceChange?.(here(next));
          refocus.current = main.current?.contains(document.activeElement) ?? false;
          setScrollTop(0);
        }
      }
    }
    setChosen(key);
  }, [
    resource,
    chosen,
    byKey,
    filter,
    searchCollapsed,
    layout,
    place,
    open,
    travels,
    onPlaceChange,
  ]);
  // The resource `selected` went to scrolls into sight once it is drawn.
  useEffect(() => {
    if (reveal.current === undefined) return;
    const row = main.current?.querySelector(`[data-key="${CSS.escape(reveal.current)}"]`);
    if (!row) return;
    reveal.current = undefined;
    row.scrollIntoView({ block: "nearest" });
  }, [order, chosen, view]);

  const handleItemKey = (event: KeyboardEvent) => {
    if (!main.current?.contains(event.target as Node)) return false;
    if (event.key === "F2" && onRename && selection.length === 1) {
      onRename(selection[0]!);
      return true;
    }
    const deletable = selection.filter(canDelete);
    if (
      !["Backspace", "Delete"].includes(event.key) ||
      !deletable.length ||
      !(onDelete || onDeleteMany)
    )
      return false;
    if (onDeleteMany) onDeleteMany(deletable);
    else deletable.forEach((resource) => onDelete?.(resource));
    return true;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const mod = event.metaKey || event.ctrlKey;
    // A control's own keys (a star, a fold) are its own.
    // In the filter, ⌘[, ⌘] and ⌘↑ are the field's (⌘↑: the caret to the start).
    const inField =
      (event.target as HTMLElement).closest(
        'input, textarea, [contenteditable="true"], [role="textbox"]',
      ) !== null;
    if (inField) return;
    if (handleItemKey(event)) {
      event.preventDefault();
      return;
    }
    if (mod && event.key === "[") travel(back);
    else if (mod && event.key === "]") travel(forward);
    else if (mod && event.key === "ArrowUp" && place.kind === "folder" && place.folder !== "")
      goTo({ ...place, folder: parentOf(place.folder) });
    else if (
      mod &&
      event.key.toLowerCase() === "d" &&
      chosenEntry?.kind === "resource" &&
      main.current?.contains(event.target as Node)
    )
      onToggleFavorite(chosenEntry.resource.key);
    else return;
    event.preventDefault();
  };

  /** What every view's collection shares: one choice, opened by Enter or a double click. */
  const collection = {
    "aria-label": "Resources",
    selectionMode,
    selectionBehavior: "replace" as const,
    selectedKeys: selectionKeys,
    onSelectionChange: (keys: Selection) => {
      const next = keys === "all" ? new Set(byKey.keys()) : new Set(keys);
      setChosenKeys(next);
      const key = [...next].at(-1);
      setChosen(key === undefined ? undefined : String(key));
      const entry = key === undefined ? undefined : byKey.get(String(key));
      tell(entry?.kind === "resource" ? entry.resource : undefined);
      onSelectionChange?.(
        [...next].flatMap((key) => {
          const item = byKey.get(String(key));
          return item?.kind === "resource" ? [item.resource] : [];
        }),
      );
    },
  };
  const act = (key: Key) => {
    const entry = byKey.get(String(key));
    if (entry) enter(entry);
  };
  const keyboardDrag = (resource?: R) =>
    onMove ? (
      <AriaButton
        slot="drag"
        className={css.keyboardDrag}
        isDisabled={!resource || !canMove(resource)}
        aria-label={resource ? `Move ${resource.name}` : "Move folder"}
      />
    ) : null;
  const star = (resource: R, focusable = true) => (
    <Star
      on={shelf.favorites.includes(resource.key)}
      name={resource.name}
      toggle={() => onToggleFavorite(resource.key)}
      focusable={focusable}
    />
  );
  // A list's first column is for pictures and folders: none of either, no column.
  const pictured = hasResourcePictures(pictureOf, previewOf, iconOf, entries);
  /** A resource's picture, or its initial; a folder, open as its row is. */
  // In a row (`bare`), a folder is its icon alone; a tile keeps the box.
  const picture = (entry: Entry<R>, className: string, open = false, bare = false) => {
    if (entry.kind === "resource" && previewOf)
      return (
        <div className={className}>
          {previewOf(entry.resource, bare, {
            focusResource: () => {
              main.current
                ?.querySelector<HTMLElement>(`[data-key="${CSS.escape(entry.resource.key)}"]`)
                ?.focus({ preventScroll: true });
            },
          })}
        </div>
      );
    const url = entry.kind === "resource" ? pictureOf?.(entry.resource) : undefined;
    return url ? (
      <img className={className} src={url} alt="" />
    ) : (
      <span
        className={entry.kind === "folder" && bare ? `${className} ${css.thumbBare}` : className}
        aria-hidden
      >
        {entry.kind === "folder" ? (
          <FolderIcon open={open} />
        ) : (
          resourceGlyph(entry.resource, iconOf)
        )}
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
  else if (tree) {
    const location = place.kind === "folder" ? place.location : "";
    const items = (node: TreeFolder<R>): ReactNode[] => [
      ...node.folders.map((folder) => {
        const entry = folderEntry(location, folder);
        return (
          <TreeItem
            key={entryKey(entry)}
            id={entryKey(entry)}
            textValue={folder.name}
            className={css.treeRow}
          >
            <TreeItemContent>
              {({ isExpanded, level }) => (
                <div
                  className={css.treeLine}
                  style={{ paddingInlineStart: `calc(${level - 1}rem + 0.5rem)` }}
                >
                  <AriaButton
                    slot="chevron"
                    className={css.twisty}
                    // A quick second click folds back: it does not go into the folder.
                    onDoubleClick={ownDoubleClick}
                    aria-label={isExpanded ? `Fold ${folder.name}` : `Unfold ${folder.name}`}
                  >
                    <FoldChevron open={isExpanded} />
                  </AriaButton>
                  {picture(entry, css.treeThumb, isExpanded, true)}
                  {keyboardDrag()}
                  <span className={css.name}>{folder.name}</span>
                </div>
              )}
            </TreeItemContent>
            {items(folder)}
          </TreeItem>
        );
      }),
      ...node.resources.map((resource) => {
        const entry: Entry<R> = { kind: "resource", resource };
        return (
          <TreeItem
            key={resource.key}
            id={resource.key}
            textValue={resource.name}
            className={css.treeRow}
            onContextMenu={(event) => contextMenu(resource, event)}
          >
            <TreeItemContent>
              {({ level }) => (
                <div
                  className={css.treeLine}
                  style={{ paddingInlineStart: `calc(${level - 1}rem + 0.5rem)` }}
                >
                  <span className={css.twisty} />
                  {keyboardDrag(resource)}
                  {picture(entry, css.treeThumb, false, true)}
                  <span className={css.name} title={resource.description}>
                    {resource.name}
                  </span>
                  {detailOf?.(resource)}
                  {actionsOf?.(resource, selectionFor(resource))}
                  {star(resource)}
                </div>
              )}
            </TreeItemContent>
          </TreeItem>
        );
      }),
    ];
    body = (
      <Tree
        {...collection}
        dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
        className={css.tree}
        expandedKeys={expanded}
        onExpandedChange={(keys) => {
          if (filter.trim()) {
            const next = new Set(searchCollapsed);
            for (const key of expanded) if (!keys.has(key)) next.add(key);
            for (const key of keys) next.delete(key);
            setSearchCollapsed(next);
          } else setOpen(new Set(keys));
        }}
        onAction={act}
      >
        {items(tree)}
      </Tree>
    );
  } else if (layout === "list")
    body = (
      <Table
        {...collection}
        dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
        className={css.list}
        onRowAction={act}
      >
        <TableHeader>
          {pictured ? <Column className={css.listHead} aria-label="Picture" /> : null}
          <Column isRowHeader className={css.listHead}>
            Name
          </Column>
          <Column className={css.listHead}>Kind</Column>
          {filtered ? <Column className={css.listHead}>Where</Column> : null}
          <Column className={css.listHead}>Modified</Column>
          <Column className={css.listHead} aria-label="Star" />
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <Row
              key={entryKey(entry)}
              id={entryKey(entry)}
              textValue={nameOf(entry)}
              className={css.listRow}
              onContextMenu={
                entry.kind === "resource"
                  ? (event) => contextMenu(entry.resource, event)
                  : undefined
              }
            >
              {pictured ? (
                <Cell className={css.cell}>{picture(entry, css.thumb, false, true)}</Cell>
              ) : null}
              <Cell className={css.cell}>
                {keyboardDrag(entry.kind === "resource" ? entry.resource : undefined)}
                {nameOf(entry)}
                {entry.kind === "resource" && entry.resource.description && (
                  <div className={css.description}>{entry.resource.description}</div>
                )}
                {entry.kind === "resource" && detailOf?.(entry.resource)}
              </Cell>
              <Cell className={`${css.cell} ${css.muted}`}>
                {entry.kind === "folder" ? "Folder" : (entry.resource.kind ?? "")}
              </Cell>
              {filtered ? (
                <Cell className={`${css.cell} ${css.muted}`}>
                  {entry.kind === "resource" ? whereOf(entry.resource, locations) : ""}
                </Cell>
              ) : null}
              <Cell className={`${css.cell} ${css.muted}`}>
                {entry.kind === "resource" && entry.resource.modified !== undefined
                  ? when.format(entry.resource.modified)
                  : ""}
              </Cell>
              <Cell className={css.cell}>
                {entry.kind === "resource" ? (
                  <>
                    {star(entry.resource)}
                    {actionsOf?.(entry.resource, selectionFor(entry.resource))}
                  </>
                ) : (
                  ""
                )}
              </Cell>
            </Row>
          ))}
        </TableBody>
      </Table>
    );
  else
    body = (
      <GridList
        {...collection}
        dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
        layout="grid"
        className={css.grid}
        onAction={act}
      >
        {entries.map((entry) => (
          <GridListItem
            key={entryKey(entry)}
            id={entryKey(entry)}
            textValue={nameOf(entry)}
            className={css.tile}
            onContextMenu={
              entry.kind === "resource" ? (event) => contextMenu(entry.resource, event) : undefined
            }
          >
            {picture(entry, css.picture)}
            <div className={css.tileFoot}>
              {keyboardDrag(entry.kind === "resource" ? entry.resource : undefined)}
              <span className={css.name} title={nameOf(entry)}>
                {nameOf(entry)}
              </span>
              {entry.kind === "resource" && star(entry.resource, false)}
              {entry.kind === "resource" &&
                actionsOf?.(entry.resource, selectionFor(entry.resource))}
            </div>
            {entry.kind === "resource" && entry.resource.description && (
              <span className={css.description}>{entry.resource.description}</span>
            )}
            {entry.kind === "resource" && detailOf?.(entry.resource)}
            {filtered && entry.kind === "resource" && (
              <span className={css.muted}>{whereOf(entry.resource, locations)}</span>
            )}
          </GridListItem>
        ))}
      </GridList>
    );

  // The places, for the sidebar or, with it hidden, the places menu.
  const links = placeLinks(locations);
  const shelfLinks = links.filter((link) => link.place.kind !== "folder");
  const locationLinks = links.filter((link) => link.place.kind === "folder");
  const sidePlace = (link: PlaceLink) => (
    <button
      key={link.key}
      type="button"
      className={css.place}
      aria-current={samePlace(place, link.place) || undefined}
      onClick={() => goTo(link.place)}
    >
      <span className={css.placeIcon} aria-hidden>
        {link.icon}
      </span>
      {link.label}
    </button>
  );
  const menuPlace = (link: PlaceLink) => (
    <MenuItem key={link.key} id={link.key} textValue={link.label}>
      <span className={css.menuPlaceIcon} aria-hidden>
        {link.icon}
      </span>
      {link.label}
    </MenuItem>
  );
  const holding = links.find((link) => holds(link, place));

  return (
    // The keys are the explorer's own while focus is in it.
    <div
      data-explorer
      className={[
        css.explorer,
        fill ? css.explorerFill : "",
        places ? "" : css.explorerWithoutPlaces,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      onKeyDown={onKeyDown}
    >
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
        {!places && (
          // The sidebar hidden, its places are a menu: every one still reachable, the current marked.
          <MenuTrigger>
            <Button size="sm" intent="ghost" iconOnly aria-label="Places">
              <PlacesIcon />
            </Button>
            <Popover placement="bottom start">
              <Menu
                aria-label="Places"
                selectionMode="single"
                selectedKeys={holding ? [holding.key] : []}
                onAction={(key) => {
                  // The place it is in (a folder of that location, too) goes nowhere.
                  const link = links.find((one) => one.key === key);
                  if (link && link !== holding) goTo(link.place);
                }}
              >
                {shelfLinks.map(menuPlace)}
                <MenuSection title="Locations">{locationLinks.map(menuPlace)}</MenuSection>
              </Menu>
            </Popover>
          </MenuTrigger>
        )}
        <nav className={css.crumbs} aria-label="Path">
          {crumbsOf(place, locations).map((crumb, at, all) => (
            <span key={at} className={css.crumb}>
              {at > 0 && <span className={css.crumbSep}>/</span>}
              <DropZone
                className={css.crumbDrop}
                aria-label={`Move to ${crumb.label}`}
                isDisabled={!onMove || crumb.place.kind !== "folder"}
                getDropOperation={(types) => (types.has(dragType) ? "move" : "cancel")}
                onDrop={async (event) => {
                  const destination = crumb.place;
                  if (!onMove || destination.kind !== "folder") return;
                  const keys = await Promise.all(
                    event.items.flatMap((item) =>
                      item.kind === "text" && item.types.has(dragType)
                        ? [item.getText(dragType)]
                        : [],
                    ),
                  );
                  const moving = resources.filter(
                    (resource) => keys.includes(resource.key) && canMove(resource),
                  );
                  if (moving.length) await onMove(moving, destination);
                }}
              >
                <Button
                  size="sm"
                  intent="ghost"
                  aria-current={at === all.length - 1 ? "location" : undefined}
                  onPress={() => goTo(crumb.place)}
                >
                  {crumb.label}
                </Button>
              </DropZone>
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
            <GridIcon />
          </Toggle>
          <Toggle id="list" iconOnly aria-label="List">
            <ListIcon />
          </Toggle>
          <Toggle id="tree" iconOnly aria-label="Tree">
            <TreeIcon />
          </Toggle>
        </ToggleGroup>
        <SearchField
          autoFocus={autoFocusFilter}
          className={css.filter}
          aria-label="Filter"
          placeholder="Filter"
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setSearchCollapsed(new Set());
            setChosen(undefined);
            tell(undefined);
          }}
        />
      </div>
      {places && (
        <nav className={css.side} aria-label="Places">
          {shelfLinks.map(sidePlace)}
          <div className={css.sideHeading}>Locations</div>
          {locationLinks.map(sidePlace)}
        </nav>
      )}
      <div
        className={css.main}
        ref={main}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        {body}
      </div>
      <div className={css.foot}>
        <span className={`${css.name} ${css.muted} ${css.footName}`}>
          {selection.length > 1
            ? `${selection.length} selected`
            : chosenEntry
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
        {selectionActions?.(selection)}
        {(onDelete || onDeleteMany) && selection.some(canDelete) && (
          <Button
            size="sm"
            intent="ghost"
            onPress={() => {
              const targets = selection.filter(canDelete);
              if (onDeleteMany) onDeleteMany(targets);
              else targets.forEach((resource) => onDelete?.(resource));
            }}
          >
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
          onPress={() => {
            if (selection.length > 1) selection.forEach(onOpen);
            else if (chosenEntry) enter(chosenEntry as Entry<R>);
          }}
        >
          {chosenEntry?.kind === "folder" ? "Go in" : openLabel}
        </Button>
      </div>
    </div>
  );
}

/** A place the sidebar and the places menu go to: the favorites, the recent, a location's top. */
interface PlaceLink {
  key: string;
  place: Place;
  icon: ReactNode;
  label: string;
}

const placeLinks = (locations: readonly ExplorerLocation[]): PlaceLink[] => [
  { key: "favorites", place: { kind: "favorites" }, icon: "★", label: "Favorites" },
  { key: "recent", place: { kind: "recent" }, icon: "◷", label: "Recent" },
  ...locations.map((location) => ({
    key: `location:${location.id}`,
    place: { kind: "folder" as const, location: location.id, folder: "" },
    icon: <LocationIcon />,
    label: location.label,
  })),
];

/** Whether `place` is in a link's place: a location holds every folder in it. */
const holds = (link: PlaceLink, place: Place) =>
  link.place.kind === "folder"
    ? place.kind === "folder" && place.location === link.place.location
    : samePlace(link.place, place);

/** Where a resource is: its location and folders, as the path shows them. */
const whereOf = (resource: Resource, locations: readonly ExplorerLocation[]) =>
  crumbsOf({ kind: "folder", location: resource.location, folder: resource.folder }, locations)
    .map((crumb) => crumb.label)
    .join(" / ");

/** A tree folder as an entry of `location`. */
const folderEntry = <R extends Resource>(location: string, folder: TreeFolder<R>): Entry<R> => ({
  kind: "folder",
  location,
  folder: folder.folder,
  name: folder.name,
});

/** The tree's rows as unfolded: each folder, its insides when open, then the resources. */
function rowsOf<R extends Resource>(
  tree: TreeFolder<R>,
  location: string,
  open: ReadonlySet<Key> | "all",
): Entry<R>[] {
  return [
    ...tree.folders.flatMap((folder) => {
      const entry = folderEntry(location, folder);
      return [
        entry,
        ...(open === "all" || open.has(entryKey(entry)) ? rowsOf(folder, location, open) : []),
      ];
    }),
    ...tree.resources.map((resource) => ({ kind: "resource" as const, resource })),
  ];
}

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
        <ResourceExplorer autoFocusFilter {...props} onCancel={onClose} />
      </Dialog>
    </Modal>
  );
}

function resourceGlyph<R extends Resource>(resource: R, iconOf?: (resource: R) => ReactNode) {
  return iconOf?.(resource) ?? resource.name.slice(0, 1).toUpperCase();
}
function hasResourcePictures(
  picture: unknown,
  preview: unknown,
  icon: unknown,
  entries: readonly { kind: string }[],
) {
  return (
    picture !== undefined ||
    preview !== undefined ||
    icon !== undefined ||
    entries.some((entry) => entry.kind === "folder")
  );
}
