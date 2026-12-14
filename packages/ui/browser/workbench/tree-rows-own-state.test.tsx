import { I18nProvider, Tree, TreeItem } from "../../src/index.ts";
import { memo, useState } from "react";
import { type Key, useDragAndDrop } from "react-aria-components";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

/**
 * A tree's row is drawn for what it shows alone. React Aria handed every row the whole tree's
 * state, so that one picked drew them all; it is patched (`patches/`). A row that was not drawn
 * since still has to act on the tree as it is now: what most of these are about.
 */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const settle = () => new Promise((done) => setTimeout(done, 80));
const names = Array.from({ length: 8 }, (_, at) => `row-${at}`);

/** The rows drawn since it was emptied: React Aria asks a row for its class each time it draws it. */
const drawn: string[] = [];

const Rows = memo(function Rows({ ids }: { ids: readonly string[] }) {
  return (
    <TreeItem id="all" title="all">
      {ids.map((id) => (
        <TreeItem
          key={id}
          id={id}
          title={id}
          className={() => {
            drawn.push(id);
            return "";
          }}
        />
      ))}
    </TreeItem>
  );
});

async function shown() {
  let selection: string[] = [];
  let moved: string[] = [];
  let add: (id: string) => void = () => {};
  function Page() {
    const [ids, setIds] = useState<readonly string[]>(names);
    const [selected, setSelected] = useState<Iterable<Key>>([]);
    const [open, setOpen] = useState<Iterable<Key>>(["all"]);
    add = (id) => setIds((before) => [...before, id]);
    const { dragAndDropHooks } = useDragAndDrop({
      getItems: (keys) => {
        moved = [...keys].map(String);
        return moved.map((key) => ({ "text/plain": key }));
      },
      onReorder: () => {},
    });
    return (
      <Tree
        aria-label="Rows"
        selectionMode="multiple"
        dragAndDropHooks={dragAndDropHooks}
        selectedKeys={selected}
        onSelectionChange={(keys) => {
          selection = keys === "all" ? ["all of them"] : [...keys].map(String);
          setSelected(keys === "all" ? [] : keys);
        }}
        expandedKeys={open}
        onExpandedChange={setOpen}
      >
        <Rows ids={ids} />
      </Tree>
    );
  }
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Page />
    </I18nProvider>,
  );
  const rows = () => [...host!.querySelectorAll<HTMLElement>('[role="row"]')];
  await expect.poll(() => rows().length).toBe(9);
  await settle();
  const row = (id: string) => rows().find((each) => each.dataset["key"] === id)!;
  return {
    rows,
    row,
    add: (id: string) => add(id),
    selection: () => selection,
    moved: () => moved,
    /** The rows marked as selected, read from the page. */
    marked: () =>
      rows()
        .filter((each) => each.getAttribute("aria-selected") === "true")
        .map((each) => each.dataset["key"]),
    click: async (id: string, modifiers?: ("Meta" | "Control" | "Shift")[]) => {
      await userEvent.click(row(id), modifiers ? { modifiers } : {});
      await settle();
    },
  };
}

const toggle = navigator.platform.startsWith("Mac") ? "Meta" : "Control";

it("a row picked draws that row and the one picked before, no other", async () => {
  const { click, marked } = await shown();
  await click("row-1");
  drawn.length = 0;
  await click("row-5");
  expect(marked()).toEqual(["row-5"]);
  expect([...new Set(drawn)].sort()).toEqual(["row-1", "row-5"]);
});

it("a row untouched since adds itself to the selection of now, and takes itself out", async () => {
  const { click, selection, marked } = await shown();
  await click("row-1");
  await click("row-3", [toggle]);
  await click("row-5", [toggle]);
  expect(selection()).toEqual(["row-1", "row-3", "row-5"]);
  expect(marked()).toEqual(["row-1", "row-3", "row-5"]);
  await click("row-3", [toggle]);
  expect(marked()).toEqual(["row-1", "row-5"]);
  await click("row-6");
  expect(marked()).toEqual(["row-6"]);
});

it("Shift picks all the rows between", async () => {
  const { click, marked } = await shown();
  await click("row-5");
  await click("row-2");
  await click("row-4", ["Shift"]);
  expect(marked()).toEqual(["row-2", "row-3", "row-4"]);
});

it("the arrows move focus and selection, one row reached by Tab", async () => {
  const { click, rows, marked } = await shown();
  await click("row-2");
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await settle();
  expect(document.activeElement?.getAttribute("data-key")).toBe("row-4");
  expect(marked()).toEqual(["row-4"]);
  const reached = rows().filter((each) => each.tabIndex === 0);
  expect(reached.map((each) => each.dataset["key"])).toEqual(["row-4"]);
  await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
  await settle();
  expect(marked()).toEqual(["row-3", "row-4"]);
});

it("a row folds and unfolds by its keys and its chevron", async () => {
  const { click, row, rows } = await shown();
  await click("all");
  await userEvent.keyboard("{ArrowLeft}");
  await expect.poll(() => rows().length).toBe(1);
  expect(row("all").getAttribute("aria-expanded")).toBe("false");
  await userEvent.click(row("all").querySelector('[slot="chevron"], button')!);
  await expect.poll(() => rows().length).toBe(9);
  expect(row("all").getAttribute("aria-expanded")).toBe("true");
});

it("each row says its place among its siblings, with one more too", async () => {
  const { add, row, rows } = await shown();
  const said = (id: string) => [
    row(id).getAttribute("aria-posinset"),
    row(id).getAttribute("aria-setsize"),
  ];
  expect([said("row-0"), said("row-7"), said("all")]).toEqual([
    ["1", "8"],
    ["8", "8"],
    ["1", "1"],
  ]);
  add("row-8");
  await expect.poll(() => rows().length).toBe(10);
  expect([said("row-0"), said("row-8")]).toEqual([
    ["1", "9"],
    ["9", "9"],
  ]);
});

it("a drag takes the rows selected now, from one not drawn since", async () => {
  const { click, row, moved } = await shown();
  await click("row-1");
  await click("row-2", [toggle]);
  await click("row-6", [toggle]);
  row("row-1").dispatchEvent(
    new DragEvent("dragstart", { bubbles: true, dataTransfer: new DataTransfer() }),
  );
  await expect.poll(() => moved()).toEqual(["row-1", "row-2", "row-6"]);
  await expect.poll(() => row("row-2").hasAttribute("data-dragging")).toBe(true);
  row("row-1").dispatchEvent(
    new DragEvent("dragend", { bubbles: true, dataTransfer: new DataTransfer() }),
  );
  await expect.poll(() => row("row-2").hasAttribute("data-dragging")).toBe(false);
});
