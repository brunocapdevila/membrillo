/**
 * A list's letters, in a real browser: a tree's row clicked leaves the app the letters it binds
 * (a tool's key after an entity picked in a scene's tree), its arrows still the tree's; walked onto
 * by the keyboard, the tree keeps its letters for type-to-find.
 */
import { createRegistry, type TestRegistry } from "../../tests/workbench/registry.ts";
import { Tree, TreeItem } from "../../src/index.ts";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { CommandsProvider } from "../../src/workbench/index.ts";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

/** A tree of rows, one of them starting with E, and E bound to the app's Rotate. */
function mount() {
  const registry: TestRegistry = createRegistry({ platform: "mac" });
  const ran = { rotate: 0, closed: 0 };
  registry.register({
    id: "rotate",
    title: "Rotate",
    keybinding: "E",
    run: () => void ran.rotate++,
  });
  // A chord whose second stroke is a row's first letter.
  registry.register({
    id: "close",
    title: "Close",
    keybinding: "Mod+K B",
    run: () => void ran.closed++,
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <CommandsProvider registry={registry}>
        <button type="button">Before</button>
        <Tree aria-label="Scene" selectionMode="single">
          <TreeItem id="board" title="board" />
          <TreeItem id="crab" title="crab" />
          <TreeItem id="entities" title="entities" />
        </Tree>
      </CommandsProvider>,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return ran;
}

const row = (id: string) => document.querySelector<HTMLElement>(`[role=row][data-key=${id}]`)!;
const focusedKey = () => document.activeElement?.closest("[role=row]")?.getAttribute("data-key");

it("a row clicked: a letter the app binds is the app's, the tree's type-to-find does not take it", async () => {
  const ran = mount();
  await userEvent.click(row("board"));
  await userEvent.keyboard("e");
  expect(ran.rotate).toBe(1);
  expect(focusedKey()).toBe("board");
  // The arrows are still the tree's.
  await userEvent.keyboard("{ArrowDown}");
  expect(focusedKey()).toBe("crab");
  // A letter no command binds still finds a row.
  await userEvent.keyboard("b");
  expect(focusedKey()).toBe("board");
  expect(ran.rotate).toBe(1);
});

it("walked onto by the keyboard: the tree keeps its letters, the app's E does not run", async () => {
  const ran = mount();
  document.querySelector<HTMLButtonElement>("button")!.focus();
  await userEvent.keyboard("{Tab}");
  expect(focusedKey()).toBe("board");
  await userEvent.keyboard("e");
  expect(focusedKey()).toBe("entities");
  expect(ran.rotate).toBe(0);
});

it("walked onto, a chord's next stroke is the chord's, not the tree's type-to-find", async () => {
  const ran = mount();
  document.querySelector<HTMLButtonElement>("button")!.focus();
  await userEvent.keyboard("{Tab}{ArrowDown}");
  expect(focusedKey()).toBe("crab");
  await userEvent.keyboard("{Meta>}k{/Meta}b");
  expect(ran.closed).toBe(1);
  expect(focusedKey()).toBe("crab");
});
