/** Snapping's magnet and panel (`SnapControls`), as Genome Studio's strip draws it. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { SnapControls, type SnapControlsProps } from "../../src/workbench/snap-controls.tsx";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

const steps = { move: [1, 0.5, 0.25], rotate: [15, 45, 90], scale: [0.1, 0.25, 0.5, 1] };

function mount(snapping: SnapControlsProps["snapping"], toggled: string[]) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <SnapControls
        snapping={snapping}
        steps={steps}
        onToggle={(kind) => toggled.push(kind)}
        onStep={() => {}}
        inverting="⌘"
      />,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return host.querySelector<HTMLButtonElement>('button[aria-label="Snapping"]')!;
}

it("the magnet turns all on from none, and all off once any is on", () => {
  const off = { on: false, step: 1 };
  const toggled: string[] = [];
  const magnet = mount({ move: off, rotate: off, scale: off }, toggled);
  expect(magnet.getAttribute("aria-pressed")).toBe("false");
  expect(magnet.querySelector("path")?.getAttribute("d")).toContain("a6 6 0 0 1-12 0z");
  magnet.click();
  expect(toggled).toEqual(["move", "rotate", "scale"]);
  cleanup?.();
  const some: string[] = [];
  const pressed = mount({ move: off, rotate: { on: true, step: 45 }, scale: off }, some);
  expect(pressed.getAttribute("aria-pressed")).toBe("true");
  pressed.click();
  expect(some).toEqual(["rotate"]);
});
