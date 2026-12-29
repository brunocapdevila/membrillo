/**
 * Typing in an explorer's filter: the letter shows as it is typed, and what it finds is drawn after,
 * let go of for the next letter. What else happens meanwhile (a choice, another place) loses neither.
 */
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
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
    if (performance.now() - start > timeout) throw new Error(`timed out: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const count = 1000;
const nameOf = (index: number) => `Leaf ${String(index).padStart(4, "0")}`;
const resources: Resource[] = Array.from({ length: count }, (_, index) => ({
  key: nameOf(index),
  name: nameOf(index),
  location: "assets",
  folder: "Leaves",
}));
const top: ExplorerPlace = { kind: "folder", location: "assets", folder: "" };

const shown = (view = "tree") => {
  const model = createExplorerModel({
    start: top,
    resume: { place: top, view, filter: "", expanded: [], scrollTop: 0 },
  });
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:0;left:0;width:320px;height:500px;display:flex";
  document.body.append(host);
  const root = createRoot(host);
  const draw = (resources: readonly Resource[]) =>
    root.render(
      <StrictMode>
        <Explorer.Root
          model={model}
          fill
          places={false}
          resources={resources}
          locations={[{ id: "assets", label: "Assets" }]}
          shelf={{ favorites: [], recent: [] }}
          onToggleFavorite={() => {}}
          onOpen={() => {}}
          selectionMode="multiple"
          start={top}
        >
          <Explorer.Frame>
            <Explorer.Toolbar>
              <Explorer.Search />
            </Explorer.Toolbar>
            <Explorer.Content />
          </Explorer.Frame>
        </Explorer.Root>
      </StrictMode>,
    );
  flushSync(() => draw(resources));
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  const content = host.querySelector<HTMLElement>("[data-explorer-content]")!;
  const row = (key: string) =>
    content.querySelector<HTMLElement>(`[role="row"][data-key="${CSS.escape(key)}"]`);
  const field = host.querySelector<HTMLInputElement>('input[aria-label="Filter"]')!;
  /** Types as a person does, up to where React has heard it: no frame, and no task after it. */
  const type = (words: string) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, words);
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
  };
  return { model, content, row, field, type, draw };
};

it("shows a letter at once, and what it finds after", async () => {
  const { content, row, field, type } = shown();
  await until(() => content.querySelector("[data-key]") !== null, "the folder");
  type("l");
  expect(field.value).toBe("l");
  // Another drawing of the field, the results still to come: the letter is not taken back.
  await Promise.resolve();
  expect(field.value).toBe("l");
  expect(row(nameOf(0))).toBeNull();
  await until(() => row(nameOf(0)) !== null, "what it finds");
});

it("ends on the last words, however fast they were typed", async () => {
  const { row, field, type } = shown();
  for (const words of ["l", "le", "lea", "leaf", "leaf ", "leaf 07", "leaf 0700"]) {
    type(words);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  await until(() => row(nameOf(700)) !== null && row(nameOf(0)) === null, "the one found");
  expect(field.value).toBe("leaf 0700");
});

it("keeps the words typed and the choice made while their results were to come", async () => {
  const { model, row, field, type } = shown();
  type("0700");
  model.choose(nameOf(700));
  await until(() => row(nameOf(700))?.getAttribute("aria-selected") === "true", "the one chosen");
  expect(field.value).toBe("0700");
  expect(row(nameOf(0))).toBeNull();
});

it("clears the words as the explorer goes elsewhere before their results came", async () => {
  const { model, row, field, type } = shown();
  type("nothing has this name");
  model.goTo({ kind: "folder", location: "assets", folder: "Leaves" });
  await until(() => row(nameOf(0)) !== null, "the folder's own");
  expect(field.value).toBe("");
});

it("stays where it was scrolled to as a resource comes in", async () => {
  const { content, row, type, draw } = shown();
  type("l");
  await until(() => row(nameOf(3)) !== null, "what it finds");
  content.scrollTop = 4000;
  await until(() => row(nameOf(3)) === null, "the rows scrolled to");
  const more = { key: "Zinnia leaf", name: "Zinnia leaf", location: "assets", folder: "Leaves" };
  flushSync(() => draw([...resources, more]));
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(content.scrollTop).toBe(4000);
});
