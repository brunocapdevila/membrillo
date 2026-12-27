/** The Floor button of a view's row (`ViewGizmoControls`' `onFloor`): there only where the host asks for it. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { ViewGizmoControls } from "../../src/workbench/view-gizmo-controls.tsx";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

function mount(onFloor?: (on: boolean) => void) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <ViewGizmoControls
        deep
        orthographic={false}
        onProjection={() => {}}
        {...(onFloor && { floor: true, onFloor })}
      />,
    ),
  );
  cleanup = () => {
    root.unmount();
    host.remove();
  };
  return host;
}

it("draws Floor only when the host hears it, pressed while the floor is shown", () => {
  expect(mount().querySelector('button[aria-label="Floor"]')).toBeNull();
  cleanup?.();
  const asked: boolean[] = [];
  const floor = mount((on) => asked.push(on)).querySelector<HTMLButtonElement>(
    'button[aria-label="Floor"]',
  )!;
  expect(floor.getAttribute("aria-pressed")).toBe("true");
  floor.click();
  expect(asked).toEqual([false]);
});
