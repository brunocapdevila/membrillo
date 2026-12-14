// @vitest-environment happy-dom
import "./style-scope.ts";
import { act, createElement as h, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vite-plus/test";
import { AppBoundary } from "../src/app-boundary.tsx";

let root: Root;
let container: HTMLDivElement;
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
  // React writes what a boundary caught to the console: kept quiet here.
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});
async function render(children: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(h(StrictMode, null, children)));
}

function Shell(): never {
  throw new Error("no catalogue");
}

it("draws its children while nothing throws", async () => {
  await render(h(AppBoundary, { name: "Genome Studio" }, h("p", null, "the studio")));
  expect(container.textContent).toBe("the studio");
  expect(container.querySelector("[data-app-failed]")).toBeNull();
});

it("says the app stopped and why, tells the app, and reloads on Reload", async () => {
  const heard: string[] = [];
  const reload = vi.fn();
  await render(
    h(
      AppBoundary,
      { name: "Genome Studio", reload, onError: (error) => heard.push((error as Error).message) },
      h(Shell),
    ),
  );
  const failed = container.querySelector("[data-app-failed]")!;
  expect(failed.getAttribute("role")).toBe("alert");
  expect(failed.querySelector("h1")!.textContent).toBe("Genome Studio stopped working.");
  expect(failed.textContent).toContain("no catalogue");
  expect(heard.at(-1)).toBe("no catalogue");
  const button = [...failed.querySelectorAll("button")].find(
    (each) => each.textContent === "Reload",
  )!;
  await act(async () => button.click());
  expect(reload).toHaveBeenCalledOnce();
});
