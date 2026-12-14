/**
 * A tree walked onto by the keyboard keeps its letters when focus then moves within it by
 * type-to-find or Home/End: still the keyboard walking, never the app's command.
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
  const ran = { rotate: 0 };
  registry.register({
    id: "rotate",
    title: "Rotate",
    keybinding: "E",
    run: () => void ran.rotate++,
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

const focusedKey = () => document.activeElement?.closest("[role=row]")?.getAttribute("data-key");

it("walked onto, then a letter moves focus: the next bound letter is still the tree's", async () => {
  const ran = mount();
  document.querySelector<HTMLButtonElement>("button")!.focus();
  await userEvent.keyboard("{Tab}");
  expect(focusedKey()).toBe("board");
  await userEvent.keyboard("c");
  expect(focusedKey()).toBe("crab");
  // "c" then "e" at once would find "ce", which no row starts with: still the tree's, none run.
  await userEvent.keyboard("e");
  expect(ran.rotate).toBe(0);
  expect(focusedKey()).toBe("crab");
  // Once type-to-find's second has passed, "e" alone finds "entities".
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await userEvent.keyboard("e");
  expect(ran.rotate).toBe(0);
  expect(focusedKey()).toBe("entities");
});

it("walked onto, then End moves focus: the next bound letter is still the tree's", async () => {
  const ran = mount();
  document.querySelector<HTMLButtonElement>("button")!.focus();
  await userEvent.keyboard("{Tab}");
  expect(focusedKey()).toBe("board");
  await userEvent.keyboard("{End}");
  expect(focusedKey()).toBe("entities");
  await userEvent.keyboard("{Home}");
  expect(focusedKey()).toBe("board");
  await userEvent.keyboard("e");
  expect(ran.rotate).toBe(0);
  expect(focusedKey()).toBe("entities");
});
