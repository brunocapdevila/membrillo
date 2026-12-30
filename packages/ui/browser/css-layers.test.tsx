/** Cascade layers: an app's plain class wins over a recipe, a reset in a lower layer does not. */
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { buttonFill } from "@membrillo/design/theme";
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

async function drawButton(style?: Record<string, string>) {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  cleanups.push(() => {
    root.unmount();
    host.remove();
  });
  root.render(
    <Button intent="primary" className="mine" style={style}>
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

it("fills a solid button with an app's own colour, its hovered and pressed states too", async () => {
  firstSheet(".mine { transition: none; }");
  const stock = await drawButton();
  const own = await drawButton(buttonFill({ ground: "rgb(0, 0, 0)", ink: "rgb(255, 255, 255)" }));
  const fills = (button: Element) =>
    [null, "data-hovered", "data-pressed"].map((state) => {
      if (state) button.setAttribute(state, "true");
      const { backgroundColor, borderColor } = getComputedStyle(button);
      if (state) button.removeAttribute(state);
      expect(borderColor).toBe(backgroundColor);
      return backgroundColor;
    });
  expect(getComputedStyle(own).color).toBe("rgb(255, 255, 255)");
  expect(fills(own)[0]).toBe("rgb(0, 0, 0)");
  // Three fills each, none of them the theme's.
  expect(new Set([...fills(own), ...fills(stock)]).size).toBe(6);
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
