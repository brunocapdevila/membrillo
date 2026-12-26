/** More tabs than fit: the one selected is scrolled to, and no scrollbar lies over the tabs' names. */
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { Tab, TabList, Tabs } from "../../src/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

it("scrolls to the tab selected, with no bar over the names", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "200px";
  const root = createRoot(host);
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const names = ["a first long name", "a second long name", "a third long name"];
  root.render(
    <Tabs selectedKey={names[2]}>
      <TabList aria-label="Documents">
        {names.map((name) => (
          <Tab key={name} id={name}>
            {name}
          </Tab>
        ))}
      </TabList>
    </Tabs>,
  );
  await expect
    .poll(() => host.querySelector('[role="tablist"]')?.scrollLeft ?? 0)
    .toBeGreaterThan(0);
  const list = host.querySelector<HTMLElement>('[role="tablist"]')!;
  expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
  const selected = list.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
  expect(selected.right).toBeLessThanOrEqual(list.getBoundingClientRect().right + 1);
  expect(getComputedStyle(list).scrollbarWidth).toBe("none");
  // Anything else that scrolls has the system's thin one: as an element that asks for it itself,
  // for a test browser may hide every bar whatever the page says (Playwright's Firefox).
  const asking = host.appendChild(document.createElement("div"));
  asking.style.setProperty("scrollbar-width", "thin", "important");
  expect(getComputedStyle(host).scrollbarWidth).toBe(getComputedStyle(asking).scrollbarWidth);
});
