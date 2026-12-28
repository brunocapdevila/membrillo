/** Items within an item (a list in a field that has a menu of its own): one ⋯ shows, the item's pointed at. */
import { itemEnd } from "@membrillo/design/styles/item-menu";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { ActionMenu, ItemMenu, menuHost } from "../../src/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

const End = ({ of }: { of: string }) => (
  <span className={itemEnd} style={{ position: "absolute", right: 0, top: 0, height: 30 }}>
    <ItemMenu
      label={of}
      menu={() => <ActionMenu label={of} groups={[[{ id: "reset", label: "Reset", run() {} }]]} />}
    />
  </span>
);

const show = () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const row = { position: "relative", width: 300, height: 30 } as const;
  flushSync(() =>
    root.render(
      <>
        <div {...menuHost} data-item="list" style={{ position: "relative", width: 300 }}>
          <p data-title style={{ height: 30, margin: 0, width: 200 }}>
            Markers
          </p>
          <End of="list" />
          {["first", "second"].map((name) => (
            <div key={name} {...menuHost} data-item={name} style={row}>
              {name}
              <End of={name} />
            </div>
          ))}
        </div>
        <p data-away style={{ height: 30 }}>
          away
        </p>
      </>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const at = (selector: string) => host.querySelector<HTMLElement>(selector)!;
  /** The items whose ⋯ is in sight. */
  const shown = () =>
    [...host.querySelectorAll("button")]
      .filter((button) => getComputedStyle(button.parentElement!).opacity === "1")
      .map((button) => button.getAttribute("aria-label"));
  return { at, shown };
};

it("shows the ⋯ of the item pointed at, not of those round it or within it", async () => {
  const { at, shown } = show();
  await userEvent.hover(at("[data-away]"));
  await expect.poll(shown).toEqual([]);
  await userEvent.hover(at('[data-item="first"]'));
  await expect.poll(shown).toEqual(["first"]);
  await userEvent.hover(at('[data-item="second"]'));
  await expect.poll(shown).toEqual(["second"]);
  await userEvent.hover(at("[data-title]"));
  await expect.poll(shown).toEqual(["list"]);
});

it("shows the ⋯ of the item the keyboard is on, not of those within it", async () => {
  const { at, shown } = show();
  await userEvent.hover(at("[data-away]"));
  at('[data-item="list"]').setAttribute("data-focus-visible", "");
  await expect.poll(shown).toEqual(["list"]);
  at('[data-item="list"]').removeAttribute("data-focus-visible");
  at('[data-item="second"]').setAttribute("data-focus-visible", "");
  await expect.poll(shown).toEqual(["second"]);
});
