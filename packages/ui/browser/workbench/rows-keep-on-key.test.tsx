import { I18nProvider, Tree, TreeItem } from "../../src/index.ts";
import { Profiler } from "react";
import { Button, ListBox, ListBoxItem, useDragAndDrop } from "react-aria-components";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

/**
 * React Aria told every row of every list and tree which the last input was, a mouse or a key:
 * a key pressed after a click, or a menu opened, drew them all. It is patched
 * (`patches/react-aria@….patch`); an update of it that loses the patch fails here.
 */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const frames = () => new Promise((done) => setTimeout(done, 100));

const ids = ["one", "two", "three"];

async function shown(kind: "tree" | "list") {
  let draws = 0;
  function Rows() {
    const { dragAndDropHooks } = useDragAndDrop({
      getItems: (keys) => [...keys].map((key) => ({ "text/plain": String(key) })),
      onReorder: () => {},
    });
    if (kind === "list")
      return (
        <ListBox aria-label="Rows" selectionMode="multiple" dragAndDropHooks={dragAndDropHooks}>
          {ids.map((id) => (
            <ListBoxItem key={id} id={id}>
              {id}
            </ListBoxItem>
          ))}
        </ListBox>
      );
    return (
      <Tree aria-label="Rows" selectionMode="multiple" dragAndDropHooks={dragAndDropHooks}>
        {ids.map((id) => (
          <TreeItem key={id} id={id} title={id} label={<Button slot="drag">{id}</Button>} />
        ))}
      </Tree>
    );
  }
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <button type="button">Elsewhere</button>
      <Profiler id="rows" onRender={() => draws++}>
        <Rows />
      </Profiler>
    </I18nProvider>,
  );
  // What is dragged: a list's row itself, a tree's by the button in it.
  const handles = kind === "list" ? '[role="option"]' : '[role="row"] [slot="drag"]';
  await expect.poll(() => host!.querySelectorAll(handles).length).toBe(3);
  await frames();
  const handle = () => host!.querySelector<HTMLElement>(handles)!;
  return {
    handle,
    elsewhere: host.querySelector("button")!,
    /** What a screen reader says of the first. */
    said: () =>
      (handle().getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent)
        .join(" "),
    drawsOf: async (act: () => Promise<void>) => {
      const before = draws;
      await act();
      await frames();
      return draws - before;
    },
  };
}

it.each(["tree", "list"] as const)(
  "a key after a click draws no row of a %s, and what is said of it follows",
  async (kind) => {
    const { elsewhere, said, drawsOf } = await shown(kind);
    await userEvent.click(elsewhere);
    await frames();
    const byMouse = said();
    expect(byMouse).toMatch(/click to start dragging/i);
    expect(await drawsOf(() => userEvent.keyboard("{Shift}{ArrowDown}"))).toBe(0);
    expect(said()).toMatch(/press enter to start dragging/i);
    expect(await drawsOf(() => userEvent.click(elsewhere))).toBe(0);
    expect(said()).toBe(byMouse);
  },
);

it("a row is still dragged from the keyboard, and says so", async () => {
  const { handle, said } = await shown("list");
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(handle());
  const before = said();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => host!.querySelector("[data-dragging]")).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => host!.querySelector("[data-dragging]")).toBeNull();
  await frames();
  expect(said()).toBe(before);
  expect(before).toMatch(/press enter to start dragging/i);
});
