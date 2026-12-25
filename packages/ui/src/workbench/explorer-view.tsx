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
import { useAnchoredSelection } from "./explorer-anchor.ts";
import { Badge, Button, Dialog, Modal } from "../index.ts";
import {
  Button as AriaButton,
  type Key,
  type Selection,
  ToggleButton,
  useDragAndDrop,
} from "react-aria-components";
import {
  useSyncExternalStore,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { renderExplorerChrome } from "./explorer-chrome.tsx";
import {
  renderExplorerBody,
  rowsOf,
  entryKey,
  type RowHandlers,
  type RowParts,
} from "./explorer-drawings.tsx";
import * as css from "@membrillo/design/styles/workbench-explorer";
import { FoldChevron, FolderIcon } from "./icons.tsx";
import {
  back,
  type Entry,
  carriedOf,
  entriesAt,
  found,
  filtering as filtersBy,
  kindsOf,
  ofKinds,
  type ExplorerLocation,
  type ExplorerView as ViewName,
  type ExplorerSession,
  foldersTo,
  forward,
  go,
  here,
  layoutOf,
  parentOf,
  type Place,
  type Resource,
  samePlace,
  type ShelfState,
  type Travels,
  treeOf,
} from "./explorer.ts";

import { createExplorerModel, type ExplorerModel } from "./explorer-model.ts";
import { useDialogDrag } from "./dialog-drag.ts";

export { useExplorer, type ExplorerContextValue } from "./explorer-context.ts";
import { ExplorerContext, useExplorer, type ExplorerContextValue } from "./explorer-context.ts";
import {
  ExplorerBody,
  ExplorerPreview,
  ExplorerPreviewMedia,
  ExplorerPreviewDetails,
  selectionPicture,
  type PresentationChanges,
  ResourceBadges,
  ResourcePicture,
} from "./explorer-preview.tsx";
import { ExplorerColumns } from "./explorer-columns.tsx";
import { sideKey } from "./explorer-edge.tsx";

export interface ResourceExplorerProps<R extends Resource> {
  /** Keep restored selection while an asynchronous resource list is loading. */
  loading?: boolean;
  /** Consumer composition of the browser's public parts; omitted uses the default surface. */
  children?: ReactNode;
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
  actionsOf?: (resource: R, selection: readonly R[], options?: { label?: string }) => ReactNode;
  onMove?: (
    resources: readonly R[],
    destination: { location: string; folder: string },
  ) => void | Promise<void>;
  canMove?: (resource: R) => boolean;
  canDelete?: (resource: R) => boolean;
  /** What an empty place says, when the app has better words than the explorer's. */
  emptyMessage?: (place: Place) => string | undefined;
  /**
   * A list's resources under a heading per kind (`resource.kind`), each folding; folders first,
   * under none. Grids and trees keep their own order.
   */
  grouped?: boolean;
  /** A resource's picture (a URL), asked as it is shown; none while it is drawn. */
  pictureOf?: (resource: R) => string | undefined;
  /** Type icon used when no picture or interactive preview is available. */
  iconOf?: (resource: R) => ReactNode;
  /** An interactive thumbnail, such as a waveform with audition; compact in rows. */
  previewOf?: (resource: R, compact: boolean, actions: { focusResource: () => void }) => ReactNode;
  /** A read-only preview in the selection pane; defaults to its picture or type icon. */
  selectionPreviewOf?: (resource: R) => ReactNode;
  /**
   * More of a resource, the app's own: badges, a size, live numbers. Drawn
   * under its name on a tile and in a list's row, after it in a tree's.
   */
  detailOf?: (resource: R) => ReactNode;
  /** Short words about a resource (`2D`): on a tile's picture, after a row's name. */
  badgesOf?: (resource: R) => readonly string[] | undefined;
  /**
   * Tells when `pictureOf` or `badgesOf` may say something new (a picture
   * drawn): each picture and badge shown asks again, alone, and the
   * explorer is not drawn again. Without it, new functions draw it again.
   */
  presentationChanges?: PresentationChanges;
  /** Where it opens: the first location by default. */
  start?: Place;
  /** Reports navigation, including Back and Forward, so a host can remember where to reopen. */
  onPlaceChange?: (place: Place) => void;
  /** Restores selection, filter, expanded folders and scroll as well as the place and view. */
  resume?: ExplorerSession;
  onSessionChange?: (session: ExplorerSession) => void;
  view?: ViewName;
  onViewChange?: (view: ViewName) => void;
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
  /** The sidebar's heading over the locations; empty, none. "Locations" by default. */
  locationsHeading?: string;
  /** The filter looks in every location, as one list, from wherever the explorer is. */
  searchEverywhere?: boolean;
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

/** Keeps a double click on a control from reaching its row (which would open it). */
const ownDoubleClick = (event: { stopPropagation: () => void }) => event.stopPropagation();

const anyResource = () => true;
const noKinds: readonly string[] = [];

/** A resource alone as a selection: the same list each time, so its row is not drawn again for it. */
const alones = new WeakMap<Resource, readonly Resource[]>();
function alone<R extends Resource>(resource: R): readonly R[] {
  let list = alones.get(resource);
  if (!list) alones.set(resource, (list = [resource]));
  return list as readonly R[];
}

/**
 * What a row draws a resource with, from what the explorer was given: made
 * again only when one of those is another, so a row is drawn again only for
 * its own resource, its star or its selection.
 */
function rowParts<R extends Resource>(given: {
  main: RefObject<HTMLDivElement | null>;
  movable: boolean;
  canMove: (resource: R) => boolean;
  handlers: RowHandlers<R>;
  pictureOf: ResourceExplorerProps<R>["pictureOf"];
  previewOf: ResourceExplorerProps<R>["previewOf"];
  iconOf: ResourceExplorerProps<R>["iconOf"];
  badgesOf: ResourceExplorerProps<R>["badgesOf"];
  presentationChanges: ResourceExplorerProps<R>["presentationChanges"];
  detailOf: ResourceExplorerProps<R>["detailOf"];
  actionsOf: ResourceExplorerProps<R>["actionsOf"];
}): RowParts<R> {
  const { main, movable, canMove, handlers, pictureOf, previewOf, iconOf } = given;
  const { badgesOf, presentationChanges, detailOf, actionsOf } = given;
  return {
    detailOf,
    actionsOf,
    keyboardDrag: (resource) =>
      movable ? (
        <AriaButton
          slot="drag"
          className={css.keyboardDrag}
          isDisabled={!resource || !canMove(resource)}
          aria-label={resource ? `Move ${resource.name}` : "Move folder"}
        />
      ) : null,
    unfold: (resource, count, open, drawn) => (
      <AriaButton
        className={drawn ? css.treeCarrier : css.unfold}
        data-open={open || undefined}
        // A quick second click folds back: it opens nothing.
        onDoubleClick={ownDoubleClick}
        aria-expanded={open}
        aria-label={`${open ? "Hide" : "Show"} what ${resource.name} carries (${count})`}
        onPress={() => handlers.toggleCarried(resource.key)}
      >
        {drawn ?? <FoldChevron open={open} />}
      </AriaButton>
    ),
    star: (resource, on, focusable = true) => (
      <Star
        on={on}
        name={resource.name}
        toggle={() => handlers.toggleFavorite(resource.key)}
        focusable={focusable}
      />
    ),
    badges: (resource, onPicture = false) => (
      <ResourceBadges
        resource={resource}
        badgesOf={badgesOf}
        changes={presentationChanges}
        draw={(words) => (
          <span className={onPicture ? css.tileBadges : css.rowBadges}>
            {words.map((word) => (
              <Badge key={word} tone={onPicture ? "onPicture" : "plain"}>
                {word}
              </Badge>
            ))}
          </span>
        )}
      />
    ),
    /** A resource's picture, or its initial; a folder, open as its row is. */
    // In a row (`bare`), a folder is its icon alone; a tile keeps the box.
    picture: (entry, className, open = false, bare = false) => {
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
      if (entry.kind === "folder")
        return (
          <span className={bare ? `${className} ${css.thumbBare}` : className} aria-hidden>
            <FolderIcon open={open} />
          </span>
        );
      return (
        <ResourcePicture
          resource={entry.resource}
          pictureOf={pictureOf}
          changes={presentationChanges}
          className={className}
          glyph={
            <span className={className} aria-hidden>
              {resourceGlyph(entry.resource, iconOf)}
            </span>
          }
        />
      );
    },
  };
}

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

function ResourceExplorer<R extends Resource>({
  children,
  model: suppliedModel,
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
  canMove = anyResource,
  canDelete = anyResource,
  emptyMessage = () => undefined,
  grouped = false,
  pictureOf,
  selectionPreviewOf,
  iconOf,
  detailOf,
  badgesOf,
  presentationChanges,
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
  locationsHeading = "Locations",
  searchEverywhere = false,
  className,
  onChoose,
  selected,
  loading = false,
}: ResourceExplorerProps<R> & { children?: ReactNode; model?: ExplorerModel }) {
  const narrow = useNarrowExplorer();
  const places = wantsPlaces && !narrow;
  const first: Place =
    resume?.place ??
    start ??
    (locations[0]
      ? { kind: "folder", location: locations[0].id, folder: "" }
      : { kind: "favorites" });
  const [ownedModel] = useState(() => createExplorerModel({ start: first, resume }));
  const model = suppliedModel ?? ownedModel;
  const state = useSyncExternalStore(model.subscribe, model.snapshot, model.snapshot);
  const travels = state.travels;
  const setTravels = (travels: Travels) => model.update({ travels });
  const ownView = state.view;
  const setOwnView = model.setView;
  useEffect(() => {
    if (!loading) model.resources(resources);
  }, [model, resources, loading]);
  useEffect(() => {
    model.reconcileViews();
  }, [model]);
  const requestedView = controlledView ?? ownView;
  const view =
    state.views.length && !state.views.some((entry) => entry.id === requestedView)
      ? state.views[0]!.id
      : requestedView;
  useEffect(() => {
    if (controlledView !== undefined) model.setView(controlledView);
  }, [model, controlledView]);
  const setView = (next: ViewName) => {
    // A tree can select descendants outside the current folder's direct children.
    // Reveal their folder in flat views without treating a layout change as a new choice.
    if (
      next !== "tree" &&
      !filtering &&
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
  const filter = state.filter;
  const kinds = state.kinds ?? noKinds;
  const filtering = filtersBy(filter, kinds);
  const chosen = state.chosen;
  const setChosen = (chosen: string | undefined) => model.update({ chosen });
  const chosenKeys = useMemo(() => new Set<Key>(state.selection), [state.selection]);
  const setChosenKeys = (keys: ReadonlySet<Key>) =>
    model.update({ selection: [...keys].map(String) });
  const keptSide = state.viewState?.[sideKey];
  const sideWidth =
    keptSide?.version === 1 && typeof keptSide.value === "number" ? keptSide.value : undefined;
  const scrollTop = state.scrollTop;
  // The session last told, and to whom: a scroll is told with it, drawing nothing again.
  const lastSession = useRef<{
    session: ExplorerSession;
    tell?: (session: ExplorerSession) => void;
  }>(undefined);
  const setScrollTop = (top: number) => {
    model.scrolled(top);
    const last = lastSession.current;
    if (last && last.session.scrollTop !== top) {
      last.session = { ...last.session, scrollTop: top };
      last.tell?.(last.session);
    }
  };
  const main = useRef<HTMLDivElement>(null);
  const place = here(travels);
  /** The tree's unfolded folders and the resources whose carried ones are shown, by their keys. */
  const open = useMemo(() => new Set<Key>(state.expanded), [state.expanded]);
  // Found by the filter, a carried resource is listed as any: none under its carrier then.
  const carried = useMemo(
    () => (filtering ? new Map<string, R[]>() : carriedOf(resources)),
    [filtering, resources],
  );
  const entries = useMemo(
    () => entriesAt(resources, place, shelf, filter, searchEverywhere, open, kinds),
    [resources, place, shelf, filter, searchEverywhere, open, kinds],
  );
  // Found everywhere, the results are one list: a tree is of one location.
  const layout = layoutOf(searchEverywhere && filtering && view === "tree" ? "list" : view, place);
  const treeShown = layout === "tree";
  const tree = useMemo(
    () =>
      treeShown && place.kind === "folder"
        ? treeOf(
            resources.filter((resource) => found(resource, filter) && ofKinds(resource, kinds)),
            place.location,
            place.folder,
            carried,
          )
        : null,
    [treeShown, resources, place, filter, kinds, carried],
  );
  const setOpen = (keys: ReadonlySet<Key>) => model.update({ expanded: [...keys].map(String) });
  /** The list's folded kinds, while the explorer is shown. */
  const [foldedGroups, setFoldedGroups] = useState<ReadonlySet<string>>(() => new Set());
  const toggleGroup = (kind: string) =>
    setFoldedGroups((folded) => {
      const next = new Set(folded);
      if (!next.delete(kind)) next.add(kind);
      return next;
    });
  const searchCollapsed = useMemo(
    () => new Set<Key>(state.searchCollapsed),
    [state.searchCollapsed],
  );
  const setSearchCollapsed = (keys: ReadonlySet<Key>) =>
    model.update({ searchCollapsed: [...keys].map(String) });
  // Reveal matching descendants without changing the user's unfiltered expansion state.
  const expanded = useMemo(
    () =>
      tree && filtering && place.kind === "folder"
        ? new Set(
            rowsOf(tree, place.location, "all")
              .filter((entry) => entry.kind === "folder")
              .map(entryKey)
              .filter((key) => !searchCollapsed.has(key)),
          )
        : open,
    [tree, filtering, place, open, searchCollapsed],
  );
  /** What is shown: the entries, or the tree's rows as unfolded (what the foot counts). */
  const order = useMemo(
    () =>
      tree
        ? rowsOf(tree, place.kind === "folder" ? place.location : "", expanded, carried)
        : entries,
    [tree, entries, expanded, place],
  );
  const byKey = useMemo(() => new Map(order.map((entry) => [entryKey(entry), entry])), [order]);
  const resourceByKey = useMemo(
    () => new Map(resources.map((resource) => [resource.key, resource])),
    [resources],
  );
  const chosenResource = chosen === undefined ? undefined : resourceByKey.get(chosen);
  const customView = view !== "grid" && view !== "list" && view !== "tree";
  /** Custom visualizations may show resources beyond the built-in folder projection. */
  const chosenEntry: Entry<R> | undefined =
    chosen === undefined
      ? undefined
      : (byKey.get(chosen) ??
        (customView && chosenResource
          ? { kind: "resource", resource: chosenResource }
          : undefined));
  const selectedIds =
    selectionMode === "multiple" && chosenKeys.has(chosen ?? "")
      ? [...chosenKeys]
      : chosen === undefined
        ? []
        : [chosen];
  const selectionKeys =
    selectionMode === "multiple" && chosenKeys.has(chosen ?? "")
      ? [...chosenKeys].filter((key) => byKey.has(String(key)))
      : chosenEntry
        ? [entryKey(chosenEntry)]
        : [];
  const modelSelection = selectedIds.flatMap((key) => {
    const resource = resourceByKey.get(String(key));
    return resource ? [resource] : [];
  });
  // What is acted on is what is seen: a custom view draws what it likes of the selection, but
  // while the filter hides some of it, it too acts on the part shown (the hidden stays chosen).
  const selection =
    customView && !filtering
      ? modelSelection
      : modelSelection.filter((resource) => byKey.has(resource.key));
  const selectionFor = (resource: R) =>
    selection.some((item) => item.key === resource.key) ? selection : alone(resource);
  const contextMenu = (
    resource: R,
    event: { preventDefault(): void; clientX: number; clientY: number },
  ) => {
    if (!onContextMenu) return;
    event.preventDefault();
    // Right-click must establish a stable return target before its menu takes focus.
    main.current
      ?.querySelector<HTMLElement>(`[data-key="${CSS.escape(resource.key)}"]`)
      ?.focus({ preventScroll: true });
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
    // The resource's icon and name, not its whole row (a tile, a line of the list).
    renderDragPreview: (items) => {
      const first = byKey.get(items[0]?.[dragType] ?? "");
      if (first?.kind !== "resource") return <span className={css.dragPreview} />;
      return (
        <span className={css.dragPreview}>
          <span aria-hidden>{resourceGlyph(first.resource, iconOf)}</span>
          <span className={css.dragPreviewName}>{first.resource.name}</span>
          {items.length > 1 && <span className={css.dragPreviewCount}>+{items.length - 1}</span>}
        </span>
      );
    },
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
    markScrolled(main.current);
    // Collections arrive asynchronously; restore again when their rows become available.
    // The scroll handler owns changes made by the person (noted in the model as they come).
  }, [order, view, scrollTop]);
  useEffect(() => {
    const session: ExplorerSession = {
      place,
      view,
      chosen,
      filter,
      kinds,
      expanded: [...open].map(String),
      scrollTop,
      selection: state.selection,
      viewState: state.viewState,
    };
    lastSession.current = { session, tell: onSessionChange };
    onSessionChange?.(session);
  }, [
    place,
    view,
    chosen,
    filter,
    kinds,
    open,
    scrollTop,
    state.selection,
    state.viewState,
    onSessionChange,
  ]);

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
    setChosenKeys(new Set());
    tell(undefined);
    // The words were a search of the place left; the kinds chosen stay, a standing choice.
    model.update({ filter: "" });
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
  const revealKey = selected ?? state.reveal;
  const resource = useMemo(
    () => (revealKey === undefined ? undefined : resources.find((one) => one.key === revealKey)),
    [revealKey, resources],
  );
  // The row chosen when the reveal below last ran: a choice told again (a host on mount, its tab
  // focused again) is no new choice, and leaves the list where the person scrolled it.
  const chosenBefore = useRef(chosen);
  useEffect(() => {
    const before = chosenBefore.current;
    chosenBefore.current = chosen;
    if (!resource) return;
    if (resource.key === chosen && state.reveal !== resource.key) return;
    if (state.reveal === resource.key && byKey.has(resource.key)) {
      // Among the entries already, it may still be scrolled out of sight, or half under the bar.
      if (before !== resource.key) reveal.current = resource.key;
      model.update({ reveal: undefined });
      return;
    }
    const key = resource.key;
    reveal.current = key;
    told.current = key;
    if (!byKey.has(key)) {
      // Out of sight: no filter hides it, and the tree unfolds down to it or it goes to its folder.
      if (filtering) model.update({ filter: "", kinds: [] });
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
    filtering,
    searchCollapsed,
    layout,
    place,
    open,
    travels,
    onPlaceChange,
    model,
    state.reveal,
  ]);
  // Nothing filtering any more (the words cleared, the last kind let go): what was chosen is
  // shown again where it is, the tree unfolded down to it, as `selected` shows one.
  const filteredBefore = useRef(filtering);
  useEffect(() => {
    const was = filteredBefore.current;
    filteredBefore.current = filtering;
    if (!was || filtering || chosen === undefined) return;
    if (byKey.has(chosen)) reveal.current = chosen;
    else if (resourceByKey.has(chosen)) model.update({ reveal: chosen });
  }, [filtering, chosen, byKey, resourceByKey, model]);
  // The resource `selected` went to scrolls into sight once it is drawn.
  useEffect(() => {
    if (reveal.current === undefined) return;
    const row = main.current?.querySelector(`[data-key="${CSS.escape(reveal.current)}"]`);
    if (!row) return;
    reveal.current = undefined;
    row.scrollIntoView({ block: "nearest" });
  }, [order, chosen, view, state.reveal]);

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

  const anchored = useAnchoredSelection(selectionKeys);
  /** What every view's collection shares: one choice, opened by Enter or a double click. */
  const collection = {
    "aria-label": "Resources",
    selectionMode,
    selectionBehavior: "replace" as const,
    selectedKeys: anchored.selectedKeys,
    onSelectionChange: (keys: Selection) => {
      anchored.keep(keys);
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
  const toggleCarried = (key: string) => {
    const next = new Set(open);
    if (!next.delete(key)) next.add(key);
    setOpen(next);
  };
  const latest = useRef({ contextMenu, onToggleFavorite, toggleCarried });
  // Kept up in an effect, not as it draws: the handlers are called on events only.
  useLayoutEffect(() => {
    latest.current = { contextMenu, onToggleFavorite, toggleCarried };
  });
  const [handlers] = useState((): RowHandlers<R> => ({
    contextMenu: (resource, event) => latest.current.contextMenu(resource, event),
    toggleFavorite: (key) => latest.current.onToggleFavorite(key),
    toggleCarried: (key) => latest.current.toggleCarried(key),
  }));
  const movable = !!onMove;
  const parts = useMemo(
    () =>
      rowParts<R>({
        main,
        movable,
        canMove,
        handlers,
        pictureOf,
        previewOf,
        iconOf,
        badgesOf,
        presentationChanges,
        detailOf,
        actionsOf,
      }),
    [
      movable,
      canMove,
      handlers,
      pictureOf,
      previewOf,
      iconOf,
      badgesOf,
      presentationChanges,
      detailOf,
      actionsOf,
    ],
  );
  const starred = (resource: R) => shelf.favorites.includes(resource.key);
  // A list's first column is for pictures and folders: none of either, no column.
  const pictured = hasResourcePictures(pictureOf, previewOf, iconOf, entries);
  const filtered = filtering || place.kind !== "folder";

  const body = renderExplorerBody({
    order,
    entries,
    tree,
    place,
    layout,
    filter,
    emptyMessage,
    collection,
    onMove,
    dragAndDropHooks,
    parts,
    handlers,
    starred,
    selectionFor,
    act,
    pictured,
    filtered,
    locations,
    expanded,
    searchCollapsed,
    setSearchCollapsed,
    setOpen,
    grouped,
    foldedGroups,
    toggleGroup,
    carried,
  });

  // The kinds the filter offers, each with the icon of its first resource, if the app gives one.
  const kindChoices = useMemo(
    () =>
      kindsOf(resources).map((choice) => {
        const first = resources.find((resource) => resource.kind === choice.kind);
        return { ...choice, icon: first && iconOf ? iconOf(first) : undefined };
      }),
    [resources, iconOf],
  );
  const chrome = renderExplorerChrome({
    travels,
    places,
    locations,
    locationsHeading,
    place,
    goTo,
    travel,
    view,
    setView,
    filter,
    autoFocusFilter,
    onMove,
    resources,
    canMove,
    selection,
    chosenEntry,
    order,
    onToggleFavorite,
    shelf,
    selectionActions,
    onDelete,
    onDeleteMany,
    canDelete,
    onCancel,
    onOpen,
    enter,
    openLabel,
    views: state.views,
    // Filtering keeps what was chosen: shown again once nothing filters.
    onFilterChange: model.filter,
    kinds,
    kindChoices,
    onKindsChange: model.filterKinds,
  });
  const value: ExplorerContextValue<R> = {
    model,
    state,
    resources,
    locations,
    entries: order,
    selection: modelSelection,
    selectionMode,
    view,
    goTo,
    setView,
    choose: (resource) => {
      model.update({ chosen: resource.key, selection: [resource.key] });
      tell(resource);
      onSelectionChange?.([resource]);
    },
    select: (records) => {
      const last = records.at(-1);
      model.update({ chosen: last?.key, selection: records.map((record) => record.key) });
      tell(last);
      onSelectionChange?.(records);
    },
    open: onOpen,
    favorite: (resource) => onToggleFavorite(resource.key),
    canMove,
    move: onMove,
    actions: (resource, options) => actionsOf?.(resource, selectionFor(resource), options),
    detail: (resource) => detailOf?.(resource),
    badges: (resource) => parts.badges(resource),
    star: (resource) => parts.star(resource, starred(resource)),
    picture: (resource) =>
      parts.picture({ kind: "resource", resource }, css.treeThumb, false, true),
    preview: (resource) =>
      selectionPreviewOf?.(resource) ??
      selectionPicture(resource, pictureOf, iconOf, presentationChanges),
    contextMenu,
    frameProps: {
      "data-explorer": true,
      className: [
        css.explorer,
        fill ? css.explorerFill : "",
        places ? "" : css.explorerWithoutPlaces,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" "),
      onKeyDown,
      style: sideWidth === undefined ? undefined : { "--explorer-side-width": `${sideWidth}px` },
    } as HTMLAttributes<HTMLDivElement>,
    contentProps: {
      "data-explorer-content": true,
      className: css.main,
      ref: main,
      onScroll: (event) => {
        markScrolled(event.currentTarget);
        setScrollTop(event.currentTarget.scrollTop);
      },
    },
    ...chrome,
    body,
  };
  return (
    <ExplorerContext.Provider value={value as unknown as ExplorerContextValue}>
      {children}
    </ExplorerContext.Provider>
  );
}

/** The explorer in a modal dialog, as an app's Open… shows it: dragged by its bar; Cancel and Escape close it. */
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
    <ExplorerDialogFrame isOpen={isOpen} onClose={onClose} title={title}>
      <DefaultResourceExplorer autoFocusFilter {...props} onCancel={onClose} />
    </ExplorerDialogFrame>
  );
}
function ExplorerDialogFrame({
  isOpen,
  onClose,
  title = "Open",
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
}) {
  return (
    <Modal
      className={css.explorerModal}
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
    >
      <Dialog aria-label={title} style={{ outline: "none" }}>
        <DraggedByBar>{children}</DraggedByBar>
      </Dialog>
    </Modal>
  );
}

/** The dialog's content, its bar what the dialog is dragged by. */
function DraggedByBar({ children }: { children?: ReactNode }) {
  const drag = useDialogDrag(`.${css.top}`, (inside) => inside.closest(`.${css.explorerModal}`));
  return (
    <div {...drag} data-explorer-dialog>
      {children}
    </div>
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

/**
 * Marks the explorer whose entries are scrolled from their top, so its bar draws the edge they
 * pass under: in a theme with no separator a row cut there would be cut along nothing. Written
 * on the element, not through state, so a scroll draws nothing again.
 */
function markScrolled(content: HTMLElement | null) {
  content
    ?.closest("[data-explorer]")
    ?.toggleAttribute("data-entries-scrolled", content.scrollTop > 0);
}

function ExplorerFrame({ children }: { children?: ReactNode }) {
  return <div {...useExplorer().frameProps}>{children}</div>;
}
function ExplorerToolbar({ children }: { children?: ReactNode }) {
  return <div className={css.top}>{children}</div>;
}
function ExplorerContent({ children }: { children?: ReactNode }) {
  return <div {...useExplorer().contentProps}>{children ?? <ExplorerViews />}</div>;
}
function ExplorerViews() {
  return (
    <>
      <Explorer.View id="grid" label="Grid">
        <Explorer.Builtin />
      </Explorer.View>
      <Explorer.View id="list" label="List">
        <Explorer.Builtin />
      </Explorer.View>
      <Explorer.View id="tree" label="Tree">
        <Explorer.Builtin />
      </Explorer.View>
      <Explorer.View id="columns" label="Columns">
        <ExplorerColumns />
      </Explorer.View>
    </>
  );
}
function ExplorerView({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children?: ReactNode;
}) {
  const { model, view } = useExplorer();
  useEffect(() => model.registerView({ id, label }), [model, id, label]);
  return view === id ? children : null;
}
const ExplorerNavigation = () => useExplorer().navigation;
const ExplorerBreadcrumbs = () => useExplorer().breadcrumbs;
const ExplorerViewPicker = () => useExplorer().viewPicker;
const ExplorerSearch = () => useExplorer().search;
const ExplorerPlaces = () => useExplorer().places;
const ExplorerBuiltin = () => useExplorer().body;
const ExplorerFooter = () => useExplorer().footer;
function ExplorerActions({ label = "Selection actions" }: { label?: string }) {
  const { selection, actions } = useExplorer();
  for (const resource of selection) {
    const menu = actions(resource, { label });
    if (menu) return menu;
  }
  return (
    <Button size="xs" intent="ghost" aria-label={label} isDisabled>
      <span aria-hidden>⋯</span>
    </Button>
  );
}
export const Explorer = {
  Root: ResourceExplorer,
  Frame: ExplorerFrame,
  DialogFrame: ExplorerDialogFrame,
  Toolbar: ExplorerToolbar,
  Navigation: ExplorerNavigation,
  Breadcrumbs: ExplorerBreadcrumbs,
  ViewPicker: ExplorerViewPicker,
  Search: ExplorerSearch,
  Actions: ExplorerActions,
  Places: ExplorerPlaces,
  Content: ExplorerContent,
  Body: ExplorerBody,
  Preview: ExplorerPreview,
  PreviewMedia: ExplorerPreviewMedia,
  PreviewDetails: ExplorerPreviewDetails,
  View: ExplorerView,
  Builtin: ExplorerBuiltin,
  Columns: ExplorerColumns,
  Footer: ExplorerFooter,
};
function DefaultResourceExplorer<R extends Resource>({
  children,
  ...props
}: ResourceExplorerProps<R>) {
  return (
    <Explorer.Root {...props}>
      {children ?? (
        <Explorer.Frame>
          <Explorer.Toolbar>
            <Explorer.Navigation />
            <Explorer.Breadcrumbs />
            <Explorer.Search />
            <Explorer.ViewPicker />
            {props.actionsOf && <Explorer.Actions />}
          </Explorer.Toolbar>
          <Explorer.Places />
          {props.fill ? (
            <Explorer.Content />
          ) : (
            <Explorer.Body>
              <Explorer.Content />
              <Explorer.Preview />
            </Explorer.Body>
          )}
          <Explorer.Footer />
        </Explorer.Frame>
      )}
    </Explorer.Root>
  );
}

export { ResourceExplorer as ExplorerRoot, DefaultResourceExplorer as ResourceExplorer };
