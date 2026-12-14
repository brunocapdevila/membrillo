// @vitest-environment happy-dom
import "./style-scope.ts";
import { act, createElement as h, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test";
import { ErrorsIndicator, type ShownError } from "../../src/workbench/errors-indicator.tsx";

let root: Root;
let container: HTMLDivElement;
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
async function render(children: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(children));
}
const button = (text: string) =>
  [...document.querySelectorAll("button")].find((each) => each.textContent === text)!;
const trigger = () => container.querySelector<HTMLElement>("[data-errors]")!;

const entry = (id: number, message: string): ShownError => ({
  id,
  at: new Date(2026, 11, 6, 14, 3, 7, 215).getTime(),
  from: id === 1 ? "react" : "page",
  message,
  detail: `${message}\n    at somewhere`,
});

it("is always there: a quiet 0 while nothing went wrong, opening an empty console", async () => {
  await render(h(ErrorsIndicator, { entries: [], onClear() {} }));
  expect(trigger().textContent).toBe("0");
  expect(trigger().getAttribute("aria-label")).toBe("No errors: open the console");
  await act(async () => trigger().click());
  expect(document.querySelector('[aria-label="Errors"]')!.textContent).toContain("No errors.");
});

it("counts the errors, lists them newest first as a console, copies one, clears them", async () => {
  const copy = vi.fn();
  const onClear = vi.fn();
  await render(
    h(ErrorsIndicator, {
      entries: [entry(1, "panel stopped"), entry(2, "refused")],
      onClear,
      copy,
    }),
  );
  expect(trigger().textContent).toBe("2");
  expect(trigger().getAttribute("aria-label")).toBe("2 errors: open the console");
  await act(async () => trigger().click());
  const rows = [...document.querySelectorAll("li details")];
  expect(rows.map((each) => each.querySelector("summary")!.textContent)).toEqual([
    "refusedpage 14:03:07.215",
    "panel stoppedreact 14:03:07.215",
  ]);
  expect(rows[1]!.querySelector("pre")!.textContent).toBe("panel stopped\n    at somewhere");
  await act(async () => (rows[1]!.querySelector("button") as HTMLElement).click());
  expect(copy).toHaveBeenCalledWith("panel stopped\n    at somewhere");
  await act(async () => button("Clear").click());
  expect(onClear).toHaveBeenCalledOnce();
});

it("never grows past two figures and a plus", async () => {
  const many = Array.from({ length: 120 }, (_, i) => entry(i + 1, `e${i}`));
  await render(h(ErrorsIndicator, { entries: many, onClear() {} }));
  expect(trigger().textContent).toBe("99+");
});
