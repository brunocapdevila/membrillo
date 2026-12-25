/** The explorer's dialog is dragged by the empty space of its chips line too. */
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { type Resource, ResourceExplorerDialog } from "../../src/workbench/index.ts";

const resources: Resource[] = [
  { key: "a", name: "Siren", location: "assets", folder: "", kind: "Patch" },
  { key: "b", name: "Tower", location: "assets", folder: "", kind: "Prefab" },
];
let host: HTMLDivElement;
let root: Root;

const until = async (check: () => boolean, what: string) => {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > 5000) throw new Error(`timed out ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
// The box that moves, its border with it.
const at = () => dialog()!.parentElement!.getBoundingClientRect();
const show = async (content: ReactNode) => {
  root.render(content);
  await until(() => !!dialog(), "the dialog");
  await Promise.all(
    dialog()!
      .parentElement!.getAnimations()
      .map((each) => each.finished),
  );
};

/** A press at (`x`, `y`), on what is there, moved by (`dx`, `dy`) and let go. */
const drag = (x: number, y: number, dx: number, dy: number) => {
  const target = document.elementFromPoint(x, y)!;
  const send = (type: string, clientX: number, clientY: number, buttons: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: "mouse",
        isPrimary: true,
        button: 0,
        buttons,
        clientX,
        clientY,
      }),
    );
  send("pointerdown", x, y, 1);
  send("pointermove", x + dx, y + dy, 1);
  send("pointerup", x + dx, y + dy, 0);
};

beforeEach(() => {
  // A made-up pointer can't be captured.
  Element.prototype.setPointerCapture = () => {};
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  root.unmount();
  host.remove();
});

it("moves by the empty space beside the kinds' chips, where the cursor is the open hand", async () => {
  await show(
    <ResourceExplorerDialog
      isOpen
      onClose={() => {}}
      resources={resources}
      locations={[{ id: "assets", label: "Assets" }]}
      shelf={{ favorites: [], recent: [] }}
      onToggleFavorite={() => {}}
      onOpen={() => {}}
      resume={{
        place: { kind: "folder", location: "assets", folder: "" },
        view: "grid",
        filter: "",
        kinds: ["Patch"],
        expanded: [],
        scrollTop: 0,
      }}
    />,
  );
  const chips = dialog()!.querySelector<HTMLElement>('[aria-label="Kinds kept"]')!;
  const line = chips.getBoundingClientRect();
  const [x, y] = [line.right - 20, line.y + line.height / 2];
  expect(chips.lastElementChild!.getBoundingClientRect().right).toBeLessThan(x);
  const under = document.elementFromPoint(x, y)!;
  expect(under.closest("button")).toBeNull();
  expect(getComputedStyle(under).cursor).toBe("grab");
  const from = at();
  drag(x, y, 30, 20);
  expect([at().x - from.x, at().y - from.y]).toEqual([30, 20]);
});
