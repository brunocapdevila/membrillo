/** A fill of an app's own that is readable at rest (WCAG AA, 4.5:1) stays so hovered and pressed. */
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vite-plus/test";
import { buttonFill } from "@membrillo/design/theme";
import { Button } from "../src/index.ts";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

async function drawButton(fill: Record<string, string>) {
  const sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = ".mine { transition: none; }";
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  cleanups.push(() => {
    root.unmount();
    host.remove();
    sheet.remove();
  });
  root.render(
    <Button intent="primary" className="mine" style={fill}>
      Save
    </Button>,
  );
  await expect.poll(() => host.querySelector("button")).not.toBeNull();
  return host.querySelector("button")!;
}

/** The WCAG luminance of a computed colour, as the sRGB bytes a canvas paints it in. */
function luminance(color: string) {
  const context = document.createElement("canvas").getContext("2d", { colorSpace: "srgb" })!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((byte) => {
    const value = byte / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(button: Element) {
  const { backgroundColor, color } = getComputedStyle(button);
  const [ground, ink] = [luminance(backgroundColor), luminance(color)];
  const ratio = (Math.max(ground, ink) + 0.05) / (Math.min(ground, ink) + 0.05);
  return Math.round(ratio * 100) / 100;
}

it.each([
  { ground: "#2563eb", ink: "#ffffff" },
  { ground: "#1d4ed8", ink: "#ffffff" },
  { ground: "#767676", ink: "#ffffff" },
  // Either side of where a fill turns from lighter to darker.
  { ground: "oklch(0.349 0.05 260)", ink: "#ffffff" },
  { ground: "oklch(0.351 0.05 260)", ink: "#ffffff" },
  { ground: "#1b1a17", ink: "#fffdf8" },
  { ground: "#fffdf8", ink: "#1b1a17" },
  { ground: "light-dark(#1b1a17, #fffdf8)", ink: "light-dark(#fffdf8, #1b1a17)" },
  { ground: "#f59e0b", ink: "#1b1a17" },
  // Black at 7:1, the least said for dark text.
  { ground: "#959595", ink: "#000000" },
])("keeps $ink on $ground at 4.5:1 or more, hovered and pressed", async (colors) => {
  const button = await drawButton(buttonFill(colors));
  const rest = contrast(button);
  const fills = new Set([getComputedStyle(button).backgroundColor]);
  button.setAttribute("data-hovered", "true");
  const hovered = contrast(button);
  fills.add(getComputedStyle(button).backgroundColor);
  button.removeAttribute("data-hovered");
  button.setAttribute("data-pressed", "true");
  const pressed = contrast(button);
  fills.add(getComputedStyle(button).backgroundColor);
  expect(fills.size).toBe(3);
  const measured = `rest ${rest}, hovered ${hovered}, pressed ${pressed}`;
  expect(rest, measured).toBeGreaterThanOrEqual(4.5);
  expect.soft(hovered, measured).toBeGreaterThanOrEqual(4.5);
  expect.soft(pressed, measured).toBeGreaterThanOrEqual(4.5);
});
