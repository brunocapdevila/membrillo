/** Toggles joined in a narrow panel: on more lines when they may wrap, on one line in a bar. */
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { Toggle, ToggleGroup } from "../../src/index.ts";

let host: HTMLDivElement | undefined;
let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  host?.remove();
  root = host = undefined;
});

const ways = ["Off", "Albedo", "Normals", "Depth", "Light", "Steps", "Motion"];

async function shown(wrap: boolean) {
  host = document.body.appendChild(document.createElement("div"));
  // A panel's row, its width a panel's.
  host.style.cssText = "width: 200px; display: flex";
  root = createRoot(host);
  root.render(
    <ToggleGroup aria-label="Surface" wrap={wrap}>
      {ways.map((way) => (
        <Toggle key={way} id={way} size="xs">
          {way}
        </Toggle>
      ))}
    </ToggleGroup>,
  );
  await expect.poll(() => host!.querySelectorAll("button").length).toBe(ways.length);
  const edge = host.getBoundingClientRect().right;
  const boxes = [...host.querySelectorAll("button")].map((way) => way.getBoundingClientRect());
  return {
    past: boxes.filter(({ right }) => right > edge).length,
    lines: new Set(boxes.map(({ top }) => top)).size,
  };
}

it("holds them all inside a narrow panel, on more lines, when it may wrap", async () => {
  const { past, lines } = await shown(true);
  expect(past).toBe(0);
  expect(lines).toBeGreaterThan(1);
});

it("stays on one line otherwise: a bar keeps its height", async () => {
  expect((await shown(false)).lines).toBe(1);
});
