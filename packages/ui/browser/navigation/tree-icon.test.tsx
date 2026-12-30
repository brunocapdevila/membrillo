/** A tree's icons in the fold's place: no disc or dot beside them, and they fold as the disc does. */
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { I18nProvider, Tree, TreeItem } from "../../src/index.ts";

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const icon = <svg data-icon width={14} height={14} aria-hidden />;

async function shown() {
  host = document.body.appendChild(document.createElement("div"));
  host.style.width = "200px";
  root = createRoot(host);
  root.render(
    <I18nProvider locale="en-GB">
      <Tree aria-label="Rows" defaultExpandedKeys={["group"]}>
        <TreeItem id="group" title="Group" icon={icon}>
          <TreeItem id="marked" title="Marked" icon={icon} />
          <TreeItem id="plain" title="Plain" />
        </TreeItem>
      </Tree>
    </I18nProvider>,
  );
  const row = (key: string) => host!.querySelector<HTMLElement>(`[role="row"][data-key="${key}"]`)!;
  await expect.poll(() => row("marked")).toBeTruthy();
  const name = (key: string) =>
    [...row(key).querySelectorAll("span")].find(
      ({ textContent, children }) => Boolean(textContent) && children.length === 0,
    )!;
  return { row, name };
}

it("draws the icon alone where the mark is, names in line with the rows that have none", async () => {
  const { row, name } = await shown();
  for (const key of ["group", "marked"]) {
    const place = row(key).querySelector("[data-icon]")!.parentElement!;
    expect(getComputedStyle(place, "::before").content).toBe("none");
    // The line is cut there, nothing painted over it.
    expect(getComputedStyle(place).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(row(key), "::before").maskImage).toContain("linear-gradient");
  }
  expect(getComputedStyle(row("plain"), "::before").maskImage).toBe("none");
  expect(name("marked").getBoundingClientRect().left).toBe(
    name("plain").getBoundingClientRect().left,
  );
});

it("folds by the icon", async () => {
  const { row } = await shown();
  // The page has the focus first: React Aria's press throws on the window's own focus event.
  window.focus();
  row("group").focus();
  await expect.poll(() => document.hasFocus()).toBe(true);
  const stroke = (key: string) =>
    Number.parseFloat(getComputedStyle(row(key).querySelector("[data-icon]")!).strokeWidth);
  const open = stroke("group");
  expect(open).toBe(stroke("marked"));
  await userEvent.click(row("group").querySelector("[data-icon]")!);
  await expect.poll(() => row("marked")).toBeNull();
  // Folded, it is told from a row with nothing under it: drawn heavier.
  expect(stroke("group")).toBeGreaterThan(open);
});
