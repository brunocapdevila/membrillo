import { memo, type PointerEvent, type ReactNode, type RefObject } from "react";
import {
  Button as AriaButton,
  ButtonContext,
  Cell,
  Column,
  GridList,
  GridListItem,
  Row,
  Table,
  TableBody,
  TableHeader,
  Tree,
  TreeItem,
  TreeItemContent,
  type Key,
  type Selection,
  useDragAndDrop,
} from "react-aria-components";
import { type ItemActionGroup, menuHost } from "../actions/item-menu.tsx";
import { ExplorerRows, type RowPlace } from "./explorer-rows.tsx";
import { FoldChevron } from "./icons.tsx";
import {
  carriedRows,
  crumbsOf,
  groupRows,
  type GroupHeading,
  type Entry,
  type Resource,
  type Place,
  type TreeFolder,
  type ExplorerLocation,
} from "./explorer.ts";
import * as css from "@membrillo/design/styles/workbench-explorer";
const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const nameOf = (entry: Entry) => (entry.kind === "folder" ? entry.name : entry.resource.name);
const ownDoubleClick = (event: { stopPropagation(): void }) => event.stopPropagation();
/**
 * A press on a list's row leaves the focus on the row. The browser would focus the cell, react-aria
 * then the first button in it, and Chrome drops the drag the press was the start of when the focus
 * moves: a resource could not be dragged by its name.
 */
const focusStaysOnRow = (event: PointerEvent) => {
  const cell = (event.target as Element).closest('[role="rowheader"], [role="gridcell"]');
  const tabIndex = cell?.getAttribute("tabindex");
  if (!cell || tabIndex == null) return;
  cell.removeAttribute("tabindex");
  requestAnimationFrame(() => {
    if (!cell.hasAttribute("tabindex")) cell.setAttribute("tabindex", tabIndex);
  });
};
interface ExplorerDrawing<R extends Resource> {
  order: readonly Entry<R>[];
  entries: readonly Entry<R>[];
  tree: TreeFolder<R> | null;
  place: Place;
  layout: string;
  filter: string;
  emptyMessage: (place: Place) => string | undefined;
  collection: {
    "aria-label": string;
    selectionMode: "single" | "multiple";
    selectionBehavior: "replace";
    selectedKeys: Iterable<Key>;
    onSelectionChange: (keys: Selection) => void;
  };
  onMove: unknown;
  dragAndDropHooks: ReturnType<typeof useDragAndDrop>["dragAndDropHooks"];
  parts: RowParts<R>;
  starred: (resource: R) => boolean;
  /** The selection a resource's actions are for: the same list while it is the same. */
  selectionFor: (resource: R) => readonly R[];
  act: (key: Key) => void;
  pictured: boolean;
  filtered: boolean;
  locations: readonly ExplorerLocation[];
  expanded: ReadonlySet<Key>;
  searchCollapsed: ReadonlySet<Key>;
  setSearchCollapsed: (keys: ReadonlySet<Key>) => void;
  setOpen: (keys: ReadonlySet<Key>) => void;
  grouped: boolean;
  foldedGroups: ReadonlySet<string>;
  toggleGroup: (kind: string) => void;
  /** What each resource carries (`Resource.within`), by its key. */
  carried: ReadonlyMap<string, readonly R[]>;
  /** Given where each entry is, drawn or not. */
  placeOf: RefObject<RowPlace | undefined>;
}
/**
 * What a row draws a resource with. The same object from one drawing of the
 * explorer to the next while what it was made from is, so a row (`memo`) is
 * drawn again only for its own resource, star or selection.
 */
export interface RowParts<R extends Resource> {
  picture: (entry: Entry<R>, className: string, open?: boolean, bare?: boolean) => ReactNode;
  keyboardDrag: (resource?: R) => ReactNode;
  /** That it is starred, said beside its name: nothing where it is not. */
  starred: (on: boolean) => ReactNode;
  detailOf?: (resource: R) => ReactNode;
  badges: (resource: R, onPicture?: boolean) => ReactNode;
  /** Its ⋯, and its right-click: what the selection it is in offers. */
  menu: (resource: R, selection: readonly R[]) => ReactNode;
  /** The chevron that shows or hides what a resource carries, and how many. */
  unfold: (resource: R, count: number, open: boolean, drawn?: ReactNode) => ReactNode;
}

/** A row's handlers, the same for the explorer's life: each acts on what is so when called. */
export interface RowHandlers<R extends Resource> {
  /** Its menu opens: chosen, unless it is among what is, before the menu acts on that. */
  pointAt: (resource: R) => void;
  /** What some resources offer, asked for as their menu opens. */
  menuOf: (resources: readonly R[]) => readonly ItemActionGroup[];
  /** Shows what the resource of `key` carries, or hides it. */
  toggleCarried: (key: string) => void;
}

interface ResourceRowProps<R extends Resource> {
  resource: R;
  parts: RowParts<R>;
  starred: boolean;
  selection: readonly R[];
}

/** What a resource carries and whether it is unfolded, or that it is carried, for its row. */
const carriage = <R extends Resource>(
  resource: R,
  carried: ReadonlyMap<string, readonly R[]>,
  open: ReadonlySet<Key>,
) => ({
  carrying: carried.get(resource.key)?.length ?? 0,
  unfolded: open.has(resource.key),
  carried: resource.within !== undefined && carried.has(resource.within),
});

export const entryKey = (entry: Entry) =>
  entry.kind === "folder" ? `folder:${entry.location}/${entry.folder}` : entry.resource.key;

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

/** The tree's rows as unfolded: each folder, its insides when open, then the resources, each one's carried when open. */
export function rowsOf<R extends Resource>(
  tree: TreeFolder<R>,
  location: string,
  open: ReadonlySet<Key> | "all",
  carried: ReadonlyMap<string, readonly R[]> = new Map(),
): Entry<R>[] {
  const isOpen = (key: string) => open === "all" || open.has(key);
  return [
    ...tree.folders.flatMap((folder) => {
      const entry = folderEntry(location, folder);
      return [entry, ...(isOpen(entryKey(entry)) ? rowsOf(folder, location, open, carried) : [])];
    }),
    ...tree.resources.flatMap((resource) =>
      carriedRows(resource, carried, { has: (key) => isOpen(key) }),
    ),
  ];
}

const groupPrefix = "group:";
const groupKey = (name: string) => `${groupPrefix}${name}`;
const isGroupKey = (key: Key) => String(key).startsWith(groupPrefix);

function renderEmpty<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const { place, filter, emptyMessage } = drawing;
  return (
    <p className={css.empty}>
      {filter.trim()
        ? `Nothing here matches “${filter.trim()}”.`
        : (emptyMessage(place) ??
          (place.kind === "favorites"
            ? "Nothing starred yet: Star is in a resource's ⋯ menu."
            : place.kind === "recent"
              ? "Nothing opened yet."
              : "This folder is empty."))}
    </p>
  );
}
/**
 * A piece of a resource's row, drawn again only for its own resource, star or
 * selection. A collection's own items are drawn again by react-aria at every
 * change of the collection (one asset saved), each with what it holds: held
 * in a piece, that is left as it was.
 */
interface PieceProps<R extends Resource> {
  resource: R;
  parts: RowParts<R>;
  starred: boolean;
  selection: readonly R[];
  level?: number;
  where?: string;
  /** How many it carries, and whether they are shown; or that it is carried by the one before it. */
  carrying?: number;
  unfolded?: boolean;
  carried?: boolean;
}
function RowPieceView<R extends Resource>({
  draw,
  ...piece
}: PieceProps<R> & { draw: (piece: PieceProps<R>) => ReactNode }) {
  return draw(piece);
}
const RowPiece = memo(RowPieceView) as typeof RowPieceView;

/**
 * A row's actions under no item's button context. A react-aria item gives its
 * buttons (its chevron, its drag handle) their props through a context made
 * anew at each draw of the item, and every button under it is drawn again for
 * that: the ⋯ of each row, for nothing, and it was most of a save's frame.
 */
const noButtonContext = {};
const ownButtons = (actions: ReactNode) =>
  actions ? (
    <ButtonContext.Provider value={noButtonContext}>{actions}</ButtonContext.Provider>
  ) : null;

function treeLine<R extends Resource>({
  resource,
  parts,
  starred,
  selection,
  level,
  carrying = 0,
  unfolded = false,
}: PieceProps<R>) {
  const { picture, keyboardDrag, detailOf, badges, menu, unfold } = parts;
  const drawn = picture({ kind: "resource", resource }, css.treeThumb, false, true);
  return (
    <div className={css.treeLine}>
      {treeGuides(level ?? 1)}
      {keyboardDrag(resource)}
      {/* What carries is its own twisty, as a folder is: its picture in every row's place. */}
      {carrying > 0 ? unfold(resource, carrying, unfolded, drawn) : drawn}
      <span className={css.rowName} title={resource.description}>
        {resource.name}
      </span>
      {detailOf && <span className={css.rowDetail}>{detailOf(resource)}</span>}
      <span className={css.rowEnd}>
        {ownButtons(menu(resource, selection))}
        {parts.starred(starred)}
        {badges(resource)}
      </span>
    </div>
  );
}

/** A resource's row of the tree, what it carries under it. */
function TreeResourceRowView<R extends Resource>({
  resource,
  parts,
  starred,
  selection,
  carrying = 0,
  unfolded = false,
  children,
}: ResourceRowProps<R> & { carrying?: number; unfolded?: boolean; children?: ReactNode }) {
  return (
    <TreeItem id={resource.key} textValue={resource.name} className={css.treeRow} {...menuHost}>
      <TreeItemContent>
        {({ level }) => (
          <RowPiece
            draw={treeLine}
            resource={resource}
            parts={parts}
            starred={starred}
            selection={selection}
            level={level}
            carrying={carrying}
            unfolded={unfolded}
          />
        )}
      </TreeItemContent>
      {children}
    </TreeItem>
  );
}
const TreeResourceRow = memo(TreeResourceRowView) as typeof TreeResourceRowView;

/** A row's indent: a guide for each folder it is inside. */
const treeGuides = (level: number) =>
  Array.from({ length: level - 1 }, (_, at) => (
    <span key={at} className={css.treeGuide} aria-hidden />
  ));

function renderTree<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const {
    tree,
    place,
    filter,
    collection,
    onMove,
    dragAndDropHooks,
    parts,
    starred,
    selectionFor,
    act,
    expanded,
    searchCollapsed,
    setSearchCollapsed,
    setOpen,
    carried,
  } = drawing;

  const location = place.kind === "folder" ? place.location : "";
  const resourceRow = (resource: R): ReactNode => {
    const under = carried.get(resource.key) ?? [];
    return (
      <TreeResourceRow
        key={resource.key}
        resource={resource}
        parts={parts}
        starred={starred(resource)}
        selection={selectionFor(resource)}
        carrying={under.length}
        unfolded={expanded.has(resource.key)}
      >
        {under.map(resourceRow)}
      </TreeResourceRow>
    );
  };
  const { picture, keyboardDrag } = parts;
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
              <div className={css.treeLine}>
                {treeGuides(level)}
                <AriaButton
                  slot="chevron"
                  className={css.treeFolderToggle}
                  // A quick second click folds back: it does not go into the folder.
                  onDoubleClick={ownDoubleClick}
                  aria-label={isExpanded ? `Fold ${folder.name}` : `Unfold ${folder.name}`}
                >
                  {/* The folder is its own twisty: open or closed, drawn so. */}
                  {picture(entry, css.treeThumb, isExpanded, true)}
                </AriaButton>
                {keyboardDrag()}
                <span className={`${css.name} ${css.treeFolderName}`}>{folder.name}</span>
              </div>
            )}
          </TreeItemContent>
          {items(folder)}
        </TreeItem>
      );
    }),
    ...node.resources.map(resourceRow),
  ];
  return (
    <ExplorerRows key="tree" view="tree" placeOf={drawing.placeOf}>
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
        {items(tree!)}
      </Tree>
    </ExplorerRows>
  );
}
/** A kind's heading row in a grouped list: across every column, its chevron, name and count. */
function groupHeadingRow(entry: GroupHeading, columns: number) {
  return (
    <Row
      key={groupKey(entry.name)}
      id={groupKey(entry.name)}
      textValue={entry.name}
      className={css.groupRow}
    >
      <Cell className={css.groupCell} colSpan={columns}>
        <span className={css.groupHeading}>
          <FoldChevron open={!entry.folded} />
          {entry.name}
          <span className={css.groupCount}>{entry.count}</span>
        </span>
      </Cell>
    </Row>
  );
}

function listPicture<R extends Resource>({ resource, parts }: PieceProps<R>) {
  return parts.picture({ kind: "resource", resource }, css.thumb, false, true);
}
function listName<R extends Resource>({
  resource,
  parts,
  starred,
  carrying = 0,
  unfolded = false,
  carried = false,
}: PieceProps<R>) {
  return (
    <>
      <div className={css.nameRow}>
        {carried && <span className={css.treeGuide} aria-hidden />}
        {carrying > 0 && parts.unfold(resource, carrying, unfolded)}
        {parts.keyboardDrag(resource)}
        <span className={css.name}>{resource.name}</span>
        {parts.starred(starred)}
        {parts.badges(resource)}
      </div>
      {resource.description && <div className={css.description}>{resource.description}</div>}
      {parts.detailOf?.(resource)}
    </>
  );
}
function listEnd<R extends Resource>({ resource, parts, selection }: PieceProps<R>) {
  return (
    <>
      {resource.modified !== undefined ? when.format(resource.modified) : ""}
      <span className={css.cellEnd}>{ownButtons(parts.menu(resource, selection))}</span>
    </>
  );
}

/** A resource's row of the list; `where` is its place, when the list says it. */
function ListResourceRowView<R extends Resource>({
  resource,
  parts,
  starred,
  selection,
  pictured,
  kinded,
  where,
  carrying,
  unfolded,
  carried,
}: ResourceRowProps<R> & {
  pictured: boolean;
  kinded: boolean;
  where: string | undefined;
  carrying: number;
  unfolded: boolean;
  carried: boolean;
}) {
  const piece = { resource, parts, starred, selection, carrying, unfolded, carried };
  return (
    <Row
      id={resource.key}
      textValue={resource.name}
      className={css.listRow}
      onPointerDown={focusStaysOnRow}
      {...menuHost}
    >
      {pictured ? (
        <Cell className={css.cell}>
          <RowPiece draw={listPicture} {...piece} />
        </Cell>
      ) : null}
      <Cell className={css.cell}>
        <RowPiece draw={listName} {...piece} />
      </Cell>
      {kinded ? <Cell className={`${css.cell} ${css.muted}`}>{resource.kind ?? ""}</Cell> : null}
      {where !== undefined ? <Cell className={`${css.cell} ${css.muted}`}>{where}</Cell> : null}
      <Cell className={`${css.cell} ${css.muted}`}>
        <RowPiece draw={listEnd} {...piece} />
      </Cell>
    </Row>
  );
}
const ListResourceRow = memo(ListResourceRowView) as typeof ListResourceRowView;

/** The narrowest each of the list's columns goes, in px. */
const columnMin = { picture: 44, name: 256, kind: 80, where: 160, modified: 170 };

function renderList<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const {
    entries,
    collection,
    onMove,
    dragAndDropHooks,
    parts,
    starred,
    selectionFor,
    act,
    pictured,
    filtered,
    locations,
    grouped,
    foldedGroups,
    toggleGroup,
    carried,
    expanded,
  } = drawing;
  const rows = grouped ? groupRows(entries, foldedGroups, filtered ? new Map() : carried) : entries;
  const headings = rows.flatMap((row) => (row.kind === "group" ? [groupKey(row.name)] : []));
  // Grouped, the headings say each row's kind: no column for it.
  const kinded = !grouped;
  const columns = (pictured ? 1 : 0) + (kinded ? 1 : 0) + (filtered ? 1 : 0) + 2;
  // As wide as its columns at their narrowest: what is in sight is told from the table's own width.
  const minWidth =
    (pictured ? columnMin.picture : 0) +
    columnMin.name +
    (kinded ? columnMin.kind : 0) +
    (filtered ? columnMin.where : 0) +
    columnMin.modified;
  const { picture, keyboardDrag } = parts;
  const folderRow = (entry: Entry<R>) => (
    <Row
      key={entryKey(entry)}
      id={entryKey(entry)}
      textValue={nameOf(entry)}
      className={css.listRow}
    >
      {pictured ? <Cell className={css.cell}>{picture(entry, css.thumb, false, true)}</Cell> : null}
      <Cell className={css.cell}>
        <div className={css.nameRow}>
          {keyboardDrag()}
          <span className={css.name}>{nameOf(entry)}</span>
        </div>
      </Cell>
      {kinded ? <Cell className={`${css.cell} ${css.muted}`}>Folder</Cell> : null}
      {filtered ? <Cell className={`${css.cell} ${css.muted}`} /> : null}
      <Cell className={`${css.cell} ${css.muted}`} />
    </Row>
  );
  const entryRow = (entry: Entry<R>) =>
    entry.kind === "folder" ? (
      folderRow(entry)
    ) : (
      <ListResourceRow
        key={entry.resource.key}
        resource={entry.resource}
        parts={parts}
        starred={starred(entry.resource)}
        selection={selectionFor(entry.resource)}
        pictured={pictured}
        kinded={kinded}
        where={filtered ? whereOf(entry.resource, locations) : undefined}
        {...carriage(entry.resource, filtered ? new Map() : carried, expanded)}
      />
    );
  return (
    <ExplorerRows key="list" view="list" placeOf={drawing.placeOf}>
      <Table
        {...collection}
        // A heading folds its kind: it is never selected.
        disabledKeys={headings}
        disabledBehavior="selection"
        dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
        className={css.list}
        style={{ minWidth }}
        onRowAction={(key) =>
          isGroupKey(key) ? toggleGroup(String(key).slice(groupPrefix.length)) : act(key)
        }
      >
        <TableHeader>
          {pictured ? (
            <Column
              className={css.listHead}
              aria-label="Picture"
              width={columnMin.picture}
              minWidth={columnMin.picture}
            />
          ) : null}
          <Column isRowHeader className={css.listHead} width="3fr" minWidth={columnMin.name}>
            Name
          </Column>
          {kinded ? (
            <Column className={css.listHead} width="1fr">
              Kind
            </Column>
          ) : null}
          {filtered ? (
            <Column className={css.listHead} width="2fr" minWidth={columnMin.where}>
              Where
            </Column>
          ) : null}
          <Column className={css.listHead} width={columnMin.modified}>
            Modified
          </Column>
        </TableHeader>
        <TableBody>
          {rows.map((entry) =>
            entry.kind === "group" ? groupHeadingRow(entry, columns) : entryRow(entry),
          )}
        </TableBody>
      </Table>
    </ExplorerRows>
  );
}
function gridTile<R extends Resource>({
  resource,
  parts,
  starred,
  selection,
  where,
  carrying = 0,
  unfolded = false,
}: PieceProps<R>) {
  const { picture, keyboardDrag, detailOf, badges, menu, unfold } = parts;
  return (
    <>
      {picture({ kind: "resource", resource }, css.picture)}
      {badges(resource, true)}
      {/* On the picture, where there is room: the name keeps the tile's width. */}
      <span className={css.tileEnds}>
        {parts.starred(starred)}
        {ownButtons(menu(resource, selection))}
      </span>
      <div className={css.tileFoot}>
        {keyboardDrag(resource)}
        <span className={css.name} title={resource.name}>
          {resource.name}
        </span>
        {carrying > 0 && (
          <span className={css.tileUnfold}>{unfold(resource, carrying, unfolded)}</span>
        )}
      </div>
      {resource.description && <span className={css.description}>{resource.description}</span>}
      {detailOf?.(resource)}
      {where !== undefined && (
        <span className={`${css.muted} ${css.tileWhere}`} title={where}>
          <bdi dir="ltr">{where}</bdi>
        </span>
      )}
    </>
  );
}

/** A resource's tile of the grid; `where` is its place, when the grid says it. */
function GridResourceTileView<R extends Resource>({
  resource,
  parts,
  starred,
  selection,
  where,
  carrying,
  unfolded,
  carried,
}: ResourceRowProps<R> & {
  where: string | undefined;
  carrying: number;
  unfolded: boolean;
  carried: boolean;
}) {
  return (
    <GridListItem
      id={resource.key}
      textValue={resource.name}
      className={carried ? `${css.tile} ${css.tileCarried}` : css.tile}
      {...menuHost}
    >
      <RowPiece
        draw={gridTile}
        resource={resource}
        parts={parts}
        starred={starred}
        selection={selection}
        where={where}
        carrying={carrying}
        unfolded={unfolded}
      />
    </GridListItem>
  );
}
const GridResourceTile = memo(GridResourceTileView) as typeof GridResourceTileView;

function renderGrid<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const {
    entries,
    collection,
    onMove,
    dragAndDropHooks,
    parts,
    starred,
    selectionFor,
    act,
    filtered,
    locations,
    carried,
    expanded,
  } = drawing;
  const { picture, keyboardDrag } = parts;
  return (
    <ExplorerRows key="grid" view="grid" placeOf={drawing.placeOf}>
      <GridList
        {...collection}
        dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
        layout="grid"
        className={css.grid}
        onAction={act}
      >
        {entries.map((entry) =>
          entry.kind === "folder" ? (
            <GridListItem
              key={entryKey(entry)}
              id={entryKey(entry)}
              textValue={nameOf(entry)}
              className={css.tile}
            >
              {picture(entry, css.picture)}
              <div className={css.tileFoot}>
                {keyboardDrag()}
                <span className={css.name} title={nameOf(entry)}>
                  {nameOf(entry)}
                </span>
              </div>
            </GridListItem>
          ) : (
            <GridResourceTile
              key={entry.resource.key}
              resource={entry.resource}
              parts={parts}
              starred={starred(entry.resource)}
              selection={selectionFor(entry.resource)}
              where={filtered ? whereOf(entry.resource, locations) : undefined}
              {...carriage(entry.resource, filtered ? new Map() : carried, expanded)}
            />
          ),
        )}
      </GridList>
    </ExplorerRows>
  );
}
export function renderExplorerBody<R extends Resource>(drawing: ExplorerDrawing<R>): ReactNode {
  if (!drawing.order.length) return renderEmpty(drawing);
  if (drawing.tree) return renderTree(drawing);
  return drawing.layout === "list" ? renderList(drawing) : renderGrid(drawing);
}
