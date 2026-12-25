/** An explorer visualization using only the public context and model. */
import { useAnchoredSelection } from "./explorer-anchor.ts";
import { Fragment, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import {
  Button as AriaButton,
  GridList,
  GridListItem,
  useDragAndDrop,
  type DropItem,
} from "react-aria-components";
import { crumbsOf, entriesAt, type Entry, type Place, type Resource } from "./explorer.ts";
import { useExplorer } from "./explorer-context.ts";
import { ExplorerEdge } from "./explorer-edge.tsx";
import * as css from "@membrillo/design/styles/workbench-explorer";
import { menuHost } from "../actions/item-menu.tsx";
import { FolderIcon } from "./icons.tsx";

const keyOf = (entry: Entry) =>
  entry.kind === "resource" ? entry.resource.key : `folder:${entry.location}/${entry.folder}`;

function useColumnScroll(key: string, horizontal = false, content?: unknown) {
  const { model } = useExplorer();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const entry = model.snapshot().viewState?.[key];
    const position = entry?.version === 1 && typeof entry.value === "number" ? entry.value : 0;
    if (ref.current) {
      if (horizontal) ref.current.scrollLeft = position;
      else ref.current.scrollTop = position;
    }
  }, [key, model, horizontal, content]);
  return {
    ref,
    onScroll: () => {
      if (!ref.current) return;
      model.update({
        viewState: {
          ...model.snapshot().viewState,
          [key]: { version: 1, value: horizontal ? ref.current.scrollLeft : ref.current.scrollTop },
        },
      });
    },
  };
}

// The widths a viewer gave columns, by how deep each is: a column keeps its width as the folder in it changes.
const widthsKey = "columns:widths";
const narrowest = 96;
const widest = 1280;
const columnLimits = () => [narrowest, widest] as const;
const slotOf = (place: Place, depth: number) =>
  place.kind === "folder" ? String(depth) : "results";

function useColumnWidths() {
  const { model, state } = useExplorer();
  const kept = state.viewState?.[widthsKey];
  const widths: Readonly<Record<string, number>> =
    kept?.version === 1 && kept.value !== null && typeof kept.value === "object"
      ? (kept.value as Record<string, number>)
      : {};
  const set = (slot: string, width: number | undefined) => {
    const { [slot]: _, ...others } = widths;
    const next = width === undefined ? others : { ...others, [slot]: width };
    model.update({
      viewState: { ...model.snapshot().viewState, [widthsKey]: { version: 1, value: next } },
    });
  };
  return { widths, set };
}

/** The column before or after one, past the line between them. */
function columnBeside(column: Element | null, forward: boolean): Element | null {
  let beside = forward ? column?.nextElementSibling : column?.previousElementSibling;
  while (beside && !beside.hasAttribute("data-column"))
    beside = forward ? beside.nextElementSibling : beside.previousElementSibling;
  return beside ?? null;
}

const labelOf = (place: Place) =>
  place.kind === "folder" ? `Column ${place.folder || "Assets"}` : "Results";

function Column({
  place,
  entries,
  next,
  width,
}: {
  place: Place;
  entries: readonly Entry[];
  next?: Place;
  width?: number;
}) {
  const browser = useExplorer();
  const scroll = useColumnScroll(`columns:${JSON.stringify(place)}`, false, entries);
  const parent = scroll.ref;
  const dragType = "application/x-milundo-resource";
  const drop = async (
    items: readonly DropItem[],
    destination: { location: string; folder: string },
  ) => {
    const keys = await Promise.all(
      items.flatMap((item) =>
        item.kind === "text" && item.types.has(dragType) ? [item.getText(dragType)] : [],
      ),
    );
    const moving = browser.resources.filter(
      (resource) => keys.includes(resource.key) && browser.canMove(resource),
    );
    if (moving.length) await browser.move?.(moving, destination);
  };
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: browser.move
      ? (keys) =>
          entries.flatMap((entry) =>
            entry.kind === "resource" &&
            keys.has(entry.resource.key) &&
            browser.canMove(entry.resource)
              ? [{ [dragType]: entry.resource.key, "text/plain": entry.resource.name }]
              : [],
          )
      : undefined,
    acceptedDragTypes: [dragType],
    getDropOperation: (target) => {
      if (!browser.move) return "cancel";
      if (target.type === "root") return place.kind === "folder" ? "move" : "cancel";
      return target.dropPosition === "on" &&
        entries.some((entry) => keyOf(entry) === target.key && entry.kind === "folder")
        ? "move"
        : "cancel";
    },
    onRootDrop: async (event) => {
      if (place.kind === "folder") await drop(event.items, place);
    },
    onItemDrop: async (event) => {
      const entry = entries.find((entry) => keyOf(entry) === event.target.key);
      if (entry?.kind === "folder") await drop(event.items, entry);
    },
  });
  const selected =
    next?.kind === "folder" ? [`folder:${next.location}/${next.folder}`] : browser.state.selection;
  const anchored = useAnchoredSelection(selected);
  const navigate = (event: KeyboardEvent) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.target !== (event.target as HTMLElement).closest('[role="row"]')
    )
      return;
    const adjacent =
      event.key === "ArrowRight" || event.key === "ArrowLeft"
        ? columnBeside(parent.current, event.key === "ArrowRight")
        : undefined;
    const row =
      adjacent?.querySelector<HTMLElement>('[role="row"][aria-selected="true"]') ??
      adjacent?.querySelector<HTMLElement>('[role="row"]');
    if (row) {
      event.preventDefault();
      event.stopPropagation();
      row.focus();
    }
  };
  const enter = (entry: Entry) => {
    if (entry.kind === "folder")
      browser.goTo({ kind: "folder", location: entry.location, folder: entry.folder });
    else browser.open(entry.resource);
  };
  return (
    <div
      {...scroll}
      className={css.browserColumn}
      data-column
      // A width the viewer gave is the column's, whatever it lists.
      style={width === undefined ? undefined : { width, minWidth: 0, maxWidth: "none" }}
      onKeyDownCapture={navigate}
    >
      <GridList
        aria-label={labelOf(place)}
        dragAndDropHooks={browser.move ? dragAndDropHooks : undefined}
        selectionMode={browser.selectionMode}
        selectionBehavior="replace"
        selectedKeys={anchored.selectedKeys}
        onSelectionChange={(keys) => {
          anchored.keep(keys);
          const chosen = entries.filter((entry) => keys === "all" || keys.has(keyOf(entry)));
          const last = chosen.at(-1);
          if (last?.kind === "folder") enter(last);
          else {
            const records = chosen.flatMap((entry) =>
              entry.kind === "resource" ? [entry.resource] : [],
            );
            if (last && place.kind === "folder") browser.goTo(place);
            browser.select(records);
          }
        }}
        onAction={(key) => {
          const entry = entries.find((entry) => keyOf(entry) === key);
          if (entry) enter(entry);
        }}
        renderEmptyState={() => "This folder is empty."}
      >
        {entries.map((entry) => (
          <GridListItem
            key={keyOf(entry)}
            id={keyOf(entry)}
            textValue={entry.kind === "folder" ? entry.name : entry.resource.name}
            className={css.browserColumnRow}
            onContextMenu={
              entry.kind === "resource" ? () => browser.pointAt(entry.resource) : undefined
            }
            {...(entry.kind === "resource" && menuHost)}
          >
            {entry.kind === "folder" ? (
              <>
                {browser.move && (
                  <AriaButton
                    slot="drag"
                    className={css.keyboardDrag}
                    isDisabled
                    aria-label="Move folder"
                  />
                )}
                <span className={`${css.treeThumb} ${css.thumbBare}`} aria-hidden>
                  <FolderIcon open={selected.includes(keyOf(entry))} />
                </span>
                <span className={css.name}>{entry.name}</span>
                <span className={css.columnChevron} aria-hidden>
                  ›
                </span>
              </>
            ) : (
              <>
                {browser.move && (
                  <AriaButton
                    slot="drag"
                    className={css.keyboardDrag}
                    isDisabled={!browser.canMove(entry.resource)}
                    aria-label={`Move ${entry.resource.name}`}
                  />
                )}
                {browser.picture(entry.resource)}
                <span className={css.rowName} title={entry.resource.description}>
                  {entry.resource.name}
                </span>
                <span className={css.rowDetail}>{browser.detail(entry.resource)}</span>
                <span className={css.rowEnd}>
                  {browser.actions(entry.resource)}
                  {browser.starred(entry.resource)}
                  {browser.badges(entry.resource)}
                </span>
              </>
            )}
          </GridListItem>
        ))}
      </GridList>
    </div>
  );
}

const noShelf = { favorites: [], recent: [] };
const everyUnfolded = { has: () => true };

export function ExplorerColumns() {
  const { model, state, locations, resources, entries } = useExplorer<Resource>();
  const columns =
    state.place.kind === "folder" && !state.filter.trim()
      ? crumbsOf(state.place, locations).map((crumb) => ({
          place: crumb.place,
          // A column has no chevrons: what a resource carries is listed right after it.
          entries: entriesAt(resources, crumb.place, noShelf, "", false, everyUnfolded),
        }))
      : [{ place: state.place, entries }];
  const scroll = useColumnScroll("columns", true, columns.length);
  const { widths, set } = useColumnWidths();
  const destination = JSON.stringify([state.place, columns.length]);
  const previousDestination = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (previousDestination.current === destination) return;
    const restoring =
      previousDestination.current === undefined &&
      model.snapshot().viewState?.columns?.version === 1;
    previousDestination.current = destination;
    if (restoring) return;
    scroll.ref.current?.lastElementChild?.scrollIntoView({ block: "nearest", inline: "end" });
  }, [destination, model, scroll.ref]);
  return (
    <div {...scroll} className={css.browserColumns} aria-label="Column explorer">
      {columns.map((column, at) => {
        const slot = slotOf(column.place, at);
        return (
          <Fragment
            key={
              column.place.kind === "folder"
                ? `${column.place.location}/${column.place.folder}`
                : column.place.kind
            }
          >
            <Column {...column} next={columns[at + 1]?.place} width={widths[slot]} />
            <ExplorerEdge
              label={`Width of ${labelOf(column.place)}`}
              limits={columnLimits}
              width={widths[slot]}
              onResize={(width) => set(slot, width)}
            />
          </Fragment>
        );
      })}
    </div>
  );
}
