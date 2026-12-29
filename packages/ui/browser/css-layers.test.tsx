/** Cascade layers: an app's plain class wins over a recipe, a reset in a lower layer does not. */
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { Button } from "../src/index.ts";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

/** A stylesheet of the app's, ahead of every other: the order that used to lose. */
function firstSheet(css: string) {
  const sheet = document.createElement("style");
  sheet.textContent = css;
  document.head.prepend(sheet);
  cleanups.push(() => sheet.remove());
}

async function drawButton() {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  cleanups.push(() => {
    root.unmount();
    host.remove();
  });
  root.render(
    <Button intent="primary" className="mine">
      Save
    </Button>,
  );
  await expect.poll(() => host.querySelector("button")).not.toBeNull();
  return host.querySelector("button")!;
}

it("lets an app's class win over a recipe's own look and its states", async () => {
  firstSheet(".mine { display: grid; background: rgb(1, 2, 3); transition: none; }");
  const button = await drawButton();
  expect(getComputedStyle(button).display).toBe("grid");
  expect(getComputedStyle(button).backgroundColor).toBe("rgb(1, 2, 3)");
  button.setAttribute("data-pressed", "true");
  expect(getComputedStyle(button).backgroundColor).toBe("rgb(1, 2, 3)");
});

it("keeps a reset of bare elements, in a layer under it, off the components", async () => {
  firstSheet("@layer reset, membrillo; @layer reset { button { display: block; } }");
  const button = await drawButton();
  expect(getComputedStyle(button).display).toBe("inline-flex");
});

it("shows a body its page hid until the styles load", () => {
  firstSheet("body { visibility: hidden; }");
  expect(getComputedStyle(document.body).visibility).toBe("visible");
});
