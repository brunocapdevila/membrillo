/**
 * A row of the explorer: its name has all of it but its badges, nothing kept for what is not shown;
 * its ⋯ comes over the name's end as it is pointed at; and a right-click opens the same menu.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import {
  createExplorerModel,
  Explorer,
  type ExplorerPlace,
  type Resource,
} from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

async function until(check: () => boolean, what: string, timeout = 5000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error(`timed out ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const folder = "Examples/Light and look";
const resources: Resource[] = [
  { key: "long", name: "toon bay (a world lit in two tones, at noon)", location: "assets", folder },
  { key: "short", name: "shapes, engine", location: "assets", folder },
];
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };
const badges = ["M"];
const detail = "changed a long while ago, by someone else";

interface Shown {
  width?: number;
  view?: "tree" | "list" | "grid" | "columns";
  badged?: boolean;
  detailed?: boolean;
  starred?: readonly string[];
}

const shown = async ({
  width = 300,
  view = "tree",
  badged = false,
  detailed = false,
  starred = [],
}: Shown = {}) => {
  const model = createExplorerModel({
    start: top,
    resume: {
      place: view === "tree" ? top : { kind: "folder", location: "assets", folder },
      view,
      filter: "",
      expanded: ["Examples", folder].map((path) => `folder:assets/${path}`),
      scrollTop: 0,
    },
  });
  await page.viewport(1000, 600);
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:500px;display:flex`;
  document.body.append(host);
  const root = createRoot(host);
  const [star, rename] = [vi.fn(), vi.fn()];
  flushSync(() =>
    root.render(
      <StrictMode>
        <Explorer.Root
          model={model}
          fill
          places={false}
          resources={resources}
          locations={[{ id: "assets", label: "Assets" }]}
          shelf={{ favorites: [...starred], recent: [] }}
          onToggleFavorite={star}
          onOpen={() => {}}
          selectionMode="multiple"
          {...(badged && { badgesOf: () => badges })}
          {...(detailed && { detailOf: () => detail })}
          menuOf={(chosen) => [
            [{ id: "rename", label: "Rename", run: () => rename(chosen.map(({ key }) => key)) }],
          ]}
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Content />
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  await until(() => host.querySelector('[data-key="short"]') !== null, "the rows");
  const row = (key: string) => host.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  const part = (key: string, name: string) =>
    row(key).querySelector<HTMLElement>(`[class*="${name}"]`)!;
  const dots = (key: string) => part(key, "itemMenu__");
  return { row, part, dots, star, rename };
};
const right = (element: Element) => element.getBoundingClientRect().right;
const items = () =>
  [...document.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent);
const opacity = (element: Element) => getComputedStyle(element).opacity;

it("gives a long name the whole row, nothing kept for a menu out of sight", async () => {
  const { row, part, dots } = await shown();
  const { paddingRight } = getComputedStyle(part("long", "treeLine"));
  // Up to the row's own padding.
  expect(right(row("long")) - right(part("long", "rowName"))).toBeLessThanOrEqual(
    Number.parseFloat(paddingRight) + 0.5,
  );
  expect(opacity(dots("long"))).toBe("0");
  await userEvent.hover(row("long"));
  await until(() => opacity(dots("long")) === "1", "the dots");
  // Over the name's end, and inside the row.
  expect(right(dots("long"))).toBeLessThanOrEqual(right(row("long")) + 0.5);
  expect(dots("long").getBoundingClientRect().left).toBeLessThan(right(part("long", "rowName")));
  expect(opacity(dots("short"))).toBe("0");
});

it.each([240, 300, 420])("keeps a badge and the dots inside a panel %i wide", async (width) => {
  const { row, part, dots } = await shown({ width, badged: true, detailed: true });
  for (const key of ["long", "short"]) {
    expect(right(part(key, "rowBadges"))).toBeLessThanOrEqual(right(row(key)) + 0.5);
    // Before the badge, which stays in sight.
    expect(right(dots(key))).toBeLessThanOrEqual(
      part(key, "rowBadges").getBoundingClientRect().left + 0.5,
    );
  }
});

it("cuts the detail to nothing before a letter of the name, and gives it its width where there is", async () => {
  const narrow = await shown({ detailed: true });
  const name = narrow.part("short", "rowName");
  expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
  const cut = narrow.part("short", "rowDetail");
  expect(cut.scrollWidth).toBeGreaterThan(cut.clientWidth);
  cleanup!();
  const wide = await shown({ width: 900, detailed: true });
  const whole = wide.part("short", "rowDetail");
  expect(whole.scrollWidth).toBeLessThanOrEqual(whole.clientWidth);
});

it.each(["tree", "list", "grid", "columns"] as const)(
  "opens the same menu by a right-click and by the dots: %s",
  async (view) => {
    const { row, dots, star, rename } = await shown({ width: 700, view });
    await userEvent.click(row("short"), { button: "right" });
    await until(() => items().length > 0, "the menu");
    const offered = items();
    expect(offered).toEqual(["Star", "Rename"]);
    // One menu, and the row it was on chosen.
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(row("short").getAttribute("aria-selected")).toBe("true");
    await userEvent.click(document.querySelectorAll('[role="menuitem"]')[1]!);
    expect(rename).toHaveBeenCalledWith(["short"]);
    await until(() => items().length === 0, "it closed");

    await userEvent.hover(row("long"));
    await userEvent.click(dots("long").querySelector("button")!);
    await until(() => items().length > 0, "the menu again");
    expect(items()).toEqual(offered);
    // Chosen by its dots as by a right-click: what the menu acts on is what is lit.
    expect(row("long").getAttribute("aria-selected")).toBe("true");
    expect(row("short").getAttribute("aria-selected")).toBe("false");
    await userEvent.click(document.querySelectorAll('[role="menuitem"]')[0]!);
    expect(star).toHaveBeenCalledWith("long");
  },
);

it.each(["the dots", "a right-click"])(
  "acts on all that is chosen, and keeps it chosen, by %s on one of them",
  async (by) => {
    const { row, dots, rename } = await shown();
    await userEvent.click(row("short"));
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    const chosen = () =>
      ["short", "long"].map((key) => row(key).getAttribute("aria-selected")).join();
    if (chosen() !== "true,true") {
      await userEvent.click(row("long"));
      await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    }
    expect(chosen()).toBe("true,true");
    await userEvent.hover(row("long"));
    if (by === "the dots") await userEvent.click(dots("long").querySelector("button")!);
    else await userEvent.click(row("long"), { button: "right" });
    await until(() => items().length > 0, "the menu");
    expect(chosen()).toBe("true,true");
    await userEvent.click(document.querySelectorAll('[role="menuitem"]')[1]!);
    expect(rename.mock.calls[0]![0]).toHaveLength(2);
  },
);

it("opens it from the keyboard, on the row that has the focus", async () => {
  const { row } = await shown();
  await userEvent.click(row("short"));
  await userEvent.keyboard("{Shift>}{F10}{/Shift}");
  await until(() => items().length > 0, "the menu");
  await userEvent.keyboard("{Escape}");
  await until(() => items().length === 0, "it closed");
  await until(() => row("short").contains(document.activeElement), "the focus back on the row");
});

it("says a resource is starred, and offers to unstar it", async () => {
  const { row, star } = await shown({ starred: ["short"] });
  expect(row("short").querySelector('[aria-label="Starred"]')).not.toBeNull();
  expect(row("long").querySelector('[aria-label="Starred"]')).toBeNull();
  await userEvent.click(row("short"), { button: "right" });
  await until(() => items().length > 0, "the menu");
  expect(items()[0]).toBe("Unstar");
  await userEvent.click(document.querySelectorAll('[role="menuitem"]')[0]!);
  expect(star).toHaveBeenCalledWith("short");
});
