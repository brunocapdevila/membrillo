/** Review of #1360: NumberField's `presets`, proofs of the findings (@membrillo/ui has no browser suite). */
import { NumberField } from "../../src/index.ts";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const each of cleanups.splice(0)) each();
});

function mount(presets: number[], defaultValue: number) {
  const seen: number[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <NumberField
        label="Snap"
        presets={presets}
        defaultValue={defaultValue}
        onChange={(v) => seen.push(v)}
      />,
    ),
  );
  cleanups.push(() => {
    root.unmount();
    host.remove();
  });
  return { input: host.querySelector("input")!, seen };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

it("finding 1: typed 60, ArrowDown goes to the preset below 60 (45)", async () => {
  const { input } = mount([15, 45, 90], 15);
  await userEvent.click(input);
  await userEvent.clear(input);
  await userEvent.type(input, "60");
  await userEvent.keyboard("{ArrowDown}");
  await settle();
  expect(input.value).toBe("45");
});

it("finding 1: typed 40, ArrowUp goes to the preset above 40 (45)", async () => {
  const { input } = mount([15, 45, 90], 15);
  await userEvent.click(input);
  await userEvent.clear(input);
  await userEvent.type(input, "40");
  await userEvent.keyboard("{ArrowUp}");
  await settle();
  expect(input.value).toBe("45");
});

it("finding 2: at 15, PageUp goes to the next preset (45)", async () => {
  const { input } = mount([15, 45, 90], 15);
  await userEvent.click(input);
  await userEvent.keyboard("{PageUp}");
  await settle();
  expect(input.value).toBe("45");
});

it("finding 2: at 0.25, PageUp goes to the next preset (0.5)", async () => {
  const { input } = mount([0.25, 0.5, 1], 0.25);
  await userEvent.click(input);
  await userEvent.keyboard("{PageUp}");
  await settle();
  expect(input.value).toBe("0.5");
});

it("control: PageUp reaches the field (no presets, 15 → 16)", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<NumberField label="Plain" defaultValue={15} />));
  cleanups.push(() => {
    root.unmount();
    host.remove();
  });
  const input = host.querySelector("input")!;
  await userEvent.click(input);
  await userEvent.keyboard("{PageUp}");
  await settle();
  expect(input.value).toBe("16");
});
