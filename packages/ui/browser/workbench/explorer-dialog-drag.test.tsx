/** The explorer's dialog is dragged by its bar, stays within reach, and opens in the middle again. */
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { useState } from "react";
import { type Resource, ResourceExplorerDialog } from "../../src/workbench/index.ts";

const resources: Resource[] = [
  { key: "a", name: "Siren", location: "assets", folder: "", kind: "Patch" },
];
let host: HTMLDivElement;
let root: Root;
let open: (isOpen: boolean) => void;
/** The cursor of what took the pointer, at each press: the one a drag shows. */
let cursors: string[];

function App() {
  const [isOpen, setOpen] = useState(true);
  open = setOpen;
  return (
    <ResourceExplorerDialog
      isOpen={isOpen}
      onClose={() => setOpen(false)}
      resources={resources}
      locations={[{ id: "assets", label: "Assets" }]}
      shelf={{ favorites: [], recent: [] }}
      onToggleFavorite={() => {}}
      onOpen={() => {}}
    />
  );
}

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
const still = async () => {
  await until(() => !!dialog(), "the dialog");
  await Promise.all(
    dialog()!
      .parentElement!.getAnimations()
      .map((each) => each.finished),
  );
};
/** The bar, at a place of it nothing else is on. */
const bar = () => dialog()!.querySelector<HTMLElement>('nav[aria-label="Path"]')!.parentElement!;

/** A press on `target`, moved by (`dx`, `dy`) and let go. */
const drag = (target: Element, dx: number, dy: number) => {
  const box = target.getBoundingClientRect();
  const [x, y] = [box.x + box.width / 2, box.y + 4];
  const send = (type: string, over: Element, clientX: number, clientY: number, buttons: number) =>
    over.dispatchEvent(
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
  send("pointerdown", target, x, y, 1);
  send("pointermove", target, x + dx / 2, y + dy / 2, 1);
  send("pointermove", target, x + dx, y + dy, 1);
  send("pointerup", target, x + dx, y + dy, 0);
};

beforeEach(async () => {
  // A made-up pointer can't be captured: the events all land on the bar here.
  cursors = [];
  Element.prototype.setPointerCapture = function () {
    this.addEventListener(
      "pointermove",
      (event) => cursors.push(getComputedStyle(event.currentTarget as Element).cursor),
      { once: true },
    );
  };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  root.render(<App />);
  await still();
});
afterEach(() => {
  root.unmount();
  host.remove();
});

it("moves with its bar, and is in the middle the next time", async () => {
  const from = at();
  drag(bar(), 30, 20);
  expect([at().x - from.x, at().y - from.y]).toEqual([30, 20]);
  drag(bar(), -50, 0);
  expect([at().x - from.x, at().y - from.y]).toEqual([-20, 20]);
  open(false);
  await until(() => !dialog(), "it closed");
  open(true);
  await still();
  expect([at().x, at().y]).toEqual([from.x, from.y]);
});

it("shows the closed hand while it is dragged, the open one after", () => {
  drag(bar(), 30, 20);
  expect(cursors).toEqual(["grabbing"]);
  expect(getComputedStyle(bar()).cursor).toBe("grab");
});

it("keeps the middle of its bar in the window, to take it back by", () => {
  const middle = () => at().x + at().width / 2;
  drag(bar(), -5000, -5000);
  expect(at().top).toBe(0);
  expect(middle()).toBeCloseTo(48, 0);
  drag(bar(), 5000, 5000);
  expect(at().top).toBeCloseTo(innerHeight - 48, 0);
  expect(middle()).toBeCloseTo(innerWidth - 48, 0);
});

it("leaves the filter, the buttons and the entries their own press", () => {
  const from = at();
  for (const own of ['input[aria-label="Filter"]', 'button[aria-label="Back"]', '[role="row"]'])
    drag(dialog()!.querySelector(own)!, 30, 20);
  expect([at().x, at().y]).toEqual([from.x, from.y]);
});
