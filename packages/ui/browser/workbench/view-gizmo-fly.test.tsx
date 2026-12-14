/** The Fly button beside a view's axes (`ViewGizmoControls`' `fly`), as Genome Studio and motas draw it. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import {
  ViewGizmoControls,
  type ViewGizmoControlsProps,
} from "../../src/workbench/view-gizmo-controls.tsx";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

function mount(fly: ViewGizmoControlsProps["fly"]) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <ViewGizmoControls
        deep
        orthographic={false}
        floor={false}
        onProjection={() => {}}
        onFloor={() => {}}
        fly={fly}
      />,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return host.querySelector<HTMLButtonElement>('button[aria-label="Fly"]');
}

it("draws Fly only when the host's camera flies, pressed while it does", () => {
  expect(mount(undefined)).toBeNull();
  cleanup?.();
  const asked: boolean[] = [];
  const button = mount({ on: true, available: true, onFly: (on) => asked.push(on) })!;
  expect(button.getAttribute("aria-pressed")).toBe("true");
  button.click();
  expect(asked).toEqual([false]);
});

it("is off where the camera cannot fly, and asks nothing", () => {
  const asked: boolean[] = [];
  const button = mount({ on: false, available: false, onFly: (on) => asked.push(on) })!;
  expect(button.disabled).toBe(true);
  button.click();
  expect(asked).toEqual([]);
});
