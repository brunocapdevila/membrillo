/** The Frame button first in a view's row (`ViewGizmoControls`' `frame`), as Genome Studio and motas draw it. */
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

function mount(frame: ViewGizmoControlsProps["frame"]) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <ViewGizmoControls
        deep={false}
        orthographic
        floor={false}
        onProjection={() => {}}
        onFloor={() => {}}
        frame={frame}
      />,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return host;
}

it("draws Frame first only when given, on in a flat view too, and says it was pressed", () => {
  expect(mount(undefined).querySelector('button[aria-label="Frame"]')).toBeNull();
  cleanup?.();
  let framed = 0;
  const host = mount({ onFrame: () => framed++ });
  const first = host.querySelector("button")!;
  expect(first.getAttribute("aria-label")).toBe("Frame");
  expect(first.disabled).toBe(false);
  first.click();
  expect(framed).toBe(1);
});
