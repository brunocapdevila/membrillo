import { I18nProvider } from "../../src/index.ts";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { DockView, layoutFrom } from "../../src/workbench/index.ts";

/** A tab's menu opens its panel apart when the app gives `onOpenApart`. */

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  document.querySelectorAll("[role=menu]").forEach((menu) => menu.remove());
  root = host = undefined;
});

const layout = layoutFrom(
  { template: `"left right" / 1fr 1fr` },
  { left: ["a", "b"], right: ["c"] },
);
const panels = Object.fromEntries(
  ["a", "b", "c"].map((id) => [id, { title: id.toUpperCase(), render: () => <p>{id}</p> }]),
);

function shown(onOpenApart?: (panel: string) => void) {
  const onLayoutChange = vi.fn();
  host = document.createElement("div");
  host.style.cssText = "position: relative; width: 800px; height: 400px; display: flex";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <I18nProvider locale="en-GB">
        <DockView
          layout={layout}
          onLayoutChange={onLayoutChange}
          panels={panels}
          {...(onOpenApart && { onOpenApart })}
        />
      </I18nProvider>,
    ),
  );
  const tab = (name: string) =>
    [...host!.querySelectorAll<HTMLElement>("[role=tab]")].find((each) =>
      each.textContent?.startsWith(name),
    )!;
  const menuItems = async (name: string) => {
    await userEvent.click(tab(name), { button: "right" });
    await expect.poll(() => document.querySelector("[role=menu]")).not.toBeNull();
    return [...document.querySelectorAll<HTMLElement>("[role=menuitem]")];
  };
  return { onLayoutChange, menuItems };
}

it("a tab's menu opens its panel in a new tab, the layout as it was", async () => {
  const onOpenApart = vi.fn();
  const { onLayoutChange, menuItems } = shown(onOpenApart);
  const item = (await menuItems("B")).find((each) => each.textContent === "Open in a new tab");
  expect(item).toBeDefined();
  await userEvent.click(item!);
  expect(onOpenApart).toHaveBeenCalledExactlyOnceWith("b");
  expect(onLayoutChange).not.toHaveBeenCalled();
});

it("without onOpenApart, no tab's menu offers it", async () => {
  const { menuItems } = shown();
  const names = (await menuItems("C")).map((each) => each.textContent);
  expect(names).toContain("Close");
  expect(names).not.toContain("Open in a new tab");
});
