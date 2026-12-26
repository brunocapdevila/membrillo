/** A tree in a panel: its rows from edge to edge, an icon in the fold's place, buttons that take no room until wanted. */
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { Button, I18nProvider, Tree, TreeItem } from "../../src/index.ts";

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const long = "a name much too long for a panel as narrow as this one is";
const icon = (
  <svg data-icon width={14} height={14}>
    <title>a box</title>
  </svg>
);

async function shown(on = false) {
  host = document.body.appendChild(document.createElement("div"));
  host.style.width = "200px";
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Tree aria-label="Rows" panel defaultExpandedKeys={["group"]} selectionMode="single">
        <TreeItem id="group" title="Group" mark={icon} trailing={3}>
          <TreeItem
            id="long"
            title={long}
            mark={icon}
            actions={
              <Button size="xs" aria-label="Hide" data-on={on || undefined}>
                o
              </Button>
            }
          />
          <TreeItem id="plain" title="Plain" />
        </TreeItem>
      </Tree>
    </I18nProvider>,
  );
  const row = (key: string) => host!.querySelector<HTMLElement>(`[role="row"][data-key="${key}"]`)!;
  await expect.poll(() => row("long")).toBeTruthy();
  const name = (key: string) =>
    [...row(key).querySelectorAll("span")].find(({ textContent, children }) =>
      Boolean(textContent && children.length === 0),
    )!;
  const button = () => row("long").querySelector<HTMLElement>('button[aria-label="Hide"]')!;
  return { row, name, button };
}
const box = (of: Element) => of.getBoundingClientRect();

it("draws its rows from edge to edge, a long name on one line and cut short inside it", async () => {
  const { row, name } = await shown();
  for (const key of ["group", "long", "plain"]) {
    expect(box(row(key)).left).toBe(box(host!).left);
    expect(box(row(key)).width).toBe(200);
    expect(box(row(key)).height).toBe(box(row("plain")).height);
  }
  expect(name("long").scrollWidth).toBeGreaterThan(name("long").clientWidth);
  expect(box(name("long")).right).toBeLessThanOrEqual(200 + box(host!).left);
});

it("stands an icon where the fold's mark is, names in line with the rows that have none", async () => {
  const { row, name } = await shown();
  expect(box(name("long")).left).toBe(box(name("plain")).left);
  // It folds, as the mark does.
  await userEvent.click(row("group").querySelector("[data-icon]")!);
  await expect.poll(() => row("long")).toBeNull();
});

it("keeps no room for a row's buttons, shown while it is pointed at", async () => {
  const { row, name, button } = await shown();
  const width = box(name("long")).width;
  expect(getComputedStyle(button()).opacity).toBe("0");
  await userEvent.hover(row("long"));
  await expect.poll(() => getComputedStyle(button()).opacity).toBe("1");
  expect(box(name("long")).width).toBe(width);
  expect(box(button()).right).toBeLessThan(box(row("long")).right);
});

it("keeps one that is on in sight, the name clear of it", async () => {
  const { name, button } = await shown(true);
  expect(getComputedStyle(button()).opacity).toBe("1");
  expect(box(name("long")).right).toBeLessThanOrEqual(box(button()).left);
});

/** Rows of a tree 300 px wide, and one of them by its key. */
async function drawn(rows: ReactNode, panel = false) {
  host = document.body.appendChild(document.createElement("div"));
  host.style.width = "300px";
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Tree aria-label="Rows" panel={panel}>
        {rows}
      </Tree>
    </I18nProvider>,
  );
  const row = (key: string) => host!.querySelector<HTMLElement>(`[role="row"][data-key="${key}"]`)!;
  await expect.poll(() => row("one")).toBeTruthy();
  return row;
}
const hide = (on: boolean) => (
  <Button size="xs" aria-label="Hide" data-on={on || undefined}>
    o
  </Button>
);
const says = (row: HTMLElement, text: string) =>
  [...row.querySelectorAll("span")].find((span) => span.textContent === text)!;

it("keeps a count beside the buttons that stay, at the row's end", async () => {
  const row = await drawn(<TreeItem id="one" title="One" trailing="12" actions={hide(true)} />);
  const button = row("one").querySelector('button[aria-label="Hide"]')!;
  expect(box(button).left - box(says(row("one"), "12")).right).toBeLessThan(20);
});

it("outside a panel too, a long name is cut short, no row wider than the tree", async () => {
  const row = await drawn(<TreeItem id="one" title={long.repeat(3)} trailing="12" />);
  expect(box(row("one")).width).toBe(300);
  expect(box(says(row("one"), "12")).right).toBeLessThanOrEqual(box(host!).right);
});

it("fills a row something is dragged onto, striped or not", async () => {
  const row = await drawn([
    <TreeItem key="one" id="one" title="One" />,
    <TreeItem key="two" id="two" title="Two" />,
  ]);
  const grounds = ["one", "two"].map((key) => {
    row(key).setAttribute("data-drop-target", "true");
    return getComputedStyle(row(key)).backgroundColor;
  });
  expect(grounds[1]).toBe(grounds[0]);
});

it("keeps a button in sight while what it opens is open", async () => {
  const row = await drawn(<TreeItem id="one" title="One" actions={hide(false)} />);
  const button = row("one").querySelector('button[aria-label="Hide"]')!;
  await userEvent.unhover(row("one"));
  expect(getComputedStyle(button).opacity).toBe("0");
  button.setAttribute("aria-expanded", "true");
  expect(getComputedStyle(button).opacity).toBe("1");
});

it.each([null, false])("draws the fold's own mark for one given as %s", async (mark) => {
  const row = await drawn(
    <TreeItem id="one" title="One" mark={mark}>
      <TreeItem id="two" title="Two" />
    </TreeItem>,
  );
  const fold = row("one").querySelector('button[slot="chevron"], button')!;
  expect(getComputedStyle(fold, "::before").content).toBe('""');
});
