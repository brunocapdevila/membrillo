/** A tree in a panel: its rows from edge to edge, an icon in the fold's place, buttons that take no room until wanted. */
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
