import type { ReactNode } from "react";
import {
  Button as AriaButton,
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
import { FoldChevron } from "./icons.tsx";
import {
  crumbsOf,
  groupRows,
  type GroupHeading,
  type Entry,
  type Resource,
  type Place,
  type TreeFolder,
  type ExplorerLocation,
} from "./explorer.ts";
import * as css from "./explorer.css.ts";
const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const nameOf = (entry: Entry) => (entry.kind === "folder" ? entry.name : entry.resource.name);
const ownDoubleClick = (event: { stopPropagation(): void }) => event.stopPropagation();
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
  picture: (entry: Entry<R>, className: string, open?: boolean, bare?: boolean) => ReactNode;
  keyboardDrag: (resource?: R) => ReactNode;
  star: (resource: R, focusable?: boolean) => ReactNode;
  detailOf?: (resource: R) => ReactNode;
  badges: (resource: R, onPicture?: boolean) => ReactNode;
  actionsOf?: (resource: R, selection: readonly R[]) => ReactNode;
  contextMenu: (
    resource: R,
    event: { preventDefault(): void; clientX: number; clientY: number },
  ) => void;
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
}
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

/** The tree's rows as unfolded: each folder, its insides when open, then the resources. */
export function rowsOf<R extends Resource>(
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
            ? "Nothing starred yet: ☆ stars a resource."
            : place.kind === "recent"
              ? "Nothing opened yet."
              : "This folder is empty."))}
    </p>
  );
}
function renderTree<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const {
    tree,
    place,
    filter,
    collection,
    onMove,
    dragAndDropHooks,
    picture,
    keyboardDrag,
    star,
    detailOf,
    badges,
    actionsOf,
    contextMenu,
    selectionFor,
    act,
    expanded,
    searchCollapsed,
    setSearchCollapsed,
    setOpen,
  } = drawing;

  const location = place.kind === "folder" ? place.location : "";
  /** A row's indent: a guide for each folder it is inside. */
  const guides = (level: number) =>
    Array.from({ length: level - 1 }, (_, at) => (
      <span key={at} className={css.treeGuide} aria-hidden />
    ));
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
                {guides(level)}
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
                <span className={`${css.name} ${css.treeFolderName}`}>{folder.name}</span>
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
              <div className={css.treeLine}>
                {guides(level)}
                <span className={css.twisty} />
                {keyboardDrag(resource)}
                {picture(entry, css.treeThumb, false, true)}
                <span className={css.rowName} title={resource.description}>
                  {resource.name}
                </span>
                {badges(resource)}
                {detailOf && <span className={css.rowDetail}>{detailOf(resource)}</span>}
                {actionsOf && (
                  <span className={css.rowQuiet}>
                    {actionsOf(resource, selectionFor(resource))}
                  </span>
                )}
                <span className={css.rowQuiet}>{star(resource)}</span>
              </div>
            )}
          </TreeItemContent>
        </TreeItem>
      );
    }),
  ];
  return (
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

function renderList<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const {
    entries,
    collection,
    onMove,
    dragAndDropHooks,
    picture,
    keyboardDrag,
    star,
    detailOf,
    badges,
    actionsOf,
    contextMenu,
    selectionFor,
    act,
    pictured,
    filtered,
    locations,
    grouped,
    foldedGroups,
    toggleGroup,
  } = drawing;
  const rows = grouped ? groupRows(entries, foldedGroups) : entries;
  const headings = rows.flatMap((row) => (row.kind === "group" ? [groupKey(row.name)] : []));
  // Grouped, the headings say each row's kind: no column for it.
  const kinded = !grouped;
  const columns = (pictured ? 1 : 0) + (kinded ? 1 : 0) + (filtered ? 1 : 0) + 3;
  const kindCell = (entry: Entry<R>) =>
    kinded ? (
      <Cell className={`${css.cell} ${css.muted}`}>
        {entry.kind === "folder" ? "Folder" : (entry.resource.kind ?? "")}
      </Cell>
    ) : null;
  const whereCell = (entry: Entry<R>) =>
    filtered ? (
      <Cell className={`${css.cell} ${css.muted}`}>
        {entry.kind === "resource" ? whereOf(entry.resource, locations) : ""}
      </Cell>
    ) : null;
  const entryRow = (entry: Entry<R>) => (
    <Row
      key={entryKey(entry)}
      id={entryKey(entry)}
      textValue={nameOf(entry)}
      className={css.listRow}
      onContextMenu={
        entry.kind === "resource" ? (event) => contextMenu(entry.resource, event) : undefined
      }
    >
      {pictured ? <Cell className={css.cell}>{picture(entry, css.thumb, false, true)}</Cell> : null}
      <Cell className={css.cell}>
        <div className={css.nameRow}>
          {keyboardDrag(entry.kind === "resource" ? entry.resource : undefined)}
          <span className={css.name}>{nameOf(entry)}</span>
          {entry.kind === "resource" && badges(entry.resource)}
        </div>
        {entry.kind === "resource" && entry.resource.description && (
          <div className={css.description}>{entry.resource.description}</div>
        )}
        {entry.kind === "resource" && detailOf?.(entry.resource)}
      </Cell>
      {kindCell(entry)}
      {whereCell(entry)}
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
  );
  return (
    <Table
      {...collection}
      // A heading folds its kind: it is never selected.
      disabledKeys={headings}
      disabledBehavior="selection"
      dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
      className={css.list}
      onRowAction={(key) =>
        isGroupKey(key) ? toggleGroup(String(key).slice(groupPrefix.length)) : act(key)
      }
    >
      <TableHeader>
        {pictured ? <Column className={css.listHead} aria-label="Picture" /> : null}
        <Column isRowHeader className={css.listHead}>
          Name
        </Column>
        {kinded ? <Column className={css.listHead}>Kind</Column> : null}
        {filtered ? <Column className={css.listHead}>Where</Column> : null}
        <Column className={css.listHead}>Modified</Column>
        <Column className={css.listHead} aria-label="Star" />
      </TableHeader>
      <TableBody>
        {rows.map((entry) =>
          entry.kind === "group" ? groupHeadingRow(entry, columns) : entryRow(entry),
        )}
      </TableBody>
    </Table>
  );
}
function renderGrid<R extends Resource>(drawing: ExplorerDrawing<R>) {
  const {
    entries,
    collection,
    onMove,
    dragAndDropHooks,
    picture,
    keyboardDrag,
    star,
    detailOf,
    badges,
    actionsOf,
    contextMenu,
    selectionFor,
    act,
    filtered,
    locations,
  } = drawing;
  return (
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
          {entry.kind === "resource" && badges(entry.resource, true)}
          <div className={css.tileFoot}>
            {keyboardDrag(entry.kind === "resource" ? entry.resource : undefined)}
            <span className={css.name} title={nameOf(entry)}>
              {nameOf(entry)}
            </span>
            {entry.kind === "resource" && star(entry.resource, false)}
            {entry.kind === "resource" && actionsOf?.(entry.resource, selectionFor(entry.resource))}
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
}
export function renderExplorerBody<R extends Resource>(drawing: ExplorerDrawing<R>): ReactNode {
  if (!drawing.order.length) return renderEmpty(drawing);
  if (drawing.tree) return renderTree(drawing);
  return drawing.layout === "list" ? renderList(drawing) : renderGrid(drawing);
}
