/** An explorer visualization using only the public context and model. */
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import {
  Button as AriaButton,
  GridList,
  GridListItem,
  useDragAndDrop,
  type DropItem,
} from "react-aria-components";
import { crumbsOf, entriesAt, type Entry, type Place, type Resource } from "./explorer.ts";
import { useExplorer } from "./explorer-context.ts";
import * as css from "./explorer.css.ts";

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

function Column({
  place,
  entries,
  next,
}: {
  place: Place;
  entries: readonly Entry[];
  next?: Place;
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
  const navigate = (event: KeyboardEvent) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.target !== (event.target as HTMLElement).closest('[role="row"]')
    )
      return;
    const adjacent =
      event.key === "ArrowRight"
        ? parent.current?.nextElementSibling
        : event.key === "ArrowLeft"
          ? parent.current?.previousElementSibling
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
    <div {...scroll} className={css.browserColumn} onKeyDownCapture={navigate}>
      <GridList
        aria-label={place.kind === "folder" ? `Column ${place.folder || "Assets"}` : "Results"}
        dragAndDropHooks={browser.move ? dragAndDropHooks : undefined}
        selectionMode={browser.selectionMode}
        selectionBehavior="replace"
        selectedKeys={selected}
        onSelectionChange={(keys) => {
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
              entry.kind === "resource"
                ? (event) => browser.contextMenu(entry.resource, event)
                : undefined
            }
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
                <span aria-hidden>▸</span>
                <span className={css.name}>{entry.name}</span>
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
                <span className={css.name}>{entry.resource.name}</span>
                {browser.badges(entry.resource)}
                {browser.detail(entry.resource)}
                {browser.actions(entry.resource)}
              </>
            )}
          </GridListItem>
        ))}
      </GridList>
    </div>
  );
}

export function ExplorerColumns() {
  const { model, state, locations, resources, entries } = useExplorer<Resource>();
  const columns =
    state.place.kind === "folder" && !state.filter.trim()
      ? crumbsOf(state.place, locations).map((crumb) => ({
          place: crumb.place,
          entries: entriesAt(resources, crumb.place, { favorites: [], recent: [] }),
        }))
      : [{ place: state.place, entries }];
  const scroll = useColumnScroll("columns", true, columns.length);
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
      {columns.map((column, at) => (
        <Column
          key={
            column.place.kind === "folder"
              ? `${column.place.location}/${column.place.folder}`
              : column.place.kind
          }
          {...column}
          next={columns[at + 1]?.place}
        />
      ))}
    </div>
  );
}
