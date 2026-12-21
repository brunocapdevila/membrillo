/**
 * Finding 31-1: every element takes the theme's `corner-shape` (squircle); a capsule must say
 * `corner-shape: round` to stay round, `<Panel radius="full">` too.
 */
import "./workbench/style-scope.ts";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { Panel } from "../src/layout/panel.tsx";

describe("Panel's corners", () => {
  it('radius="full" stays round', () => {
    const html = renderToStaticMarkup(createElement(Panel, { radius: "full" }));
    expect(html).toMatch(/border-radius/);
    expect(html).toMatch(/corner-shape:\s*round/);
  });

  it("another radius takes the theme's shape", () => {
    expect(renderToStaticMarkup(createElement(Panel, { radius: "lg" }))).not.toMatch(
      /corner-shape/,
    );
  });
});
