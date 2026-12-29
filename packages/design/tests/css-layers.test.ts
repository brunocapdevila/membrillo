import { readdirSync } from "node:fs";
import { setAdapter } from "@vanilla-extract/css/adapter";
import { endFileScope, setFileScope } from "@vanilla-extract/css/fileScope";
import { transformCss } from "@vanilla-extract/css/transformCss";
import { describe, expect, it } from "vite-plus/test";
import { cssLayers, inLayer, packedCssLayers } from "../css-layers.ts";
import { layerOrder, layers } from "../src/theme/layers.ts";

type Adapter = Parameters<typeof setAdapter>[0];

const recipe = ".a { color: red; }";
const styles = "/membrillo/packages/design/src/styles";

/** The CSS vanilla-extract makes of what `write` calls. */
async function written(write: () => void | Promise<void>) {
  const composedClassLists: Parameters<Adapter["registerComposition"]>[0][] = [];
  const localClassNames = new Set<string>();
  const cssObjs: Parameters<Adapter["appendCss"]>[0][] = [];
  setAdapter({
    appendCss: (css) => void cssObjs.push(css),
    registerClassName: (name) => void localClassNames.add(name),
    registerComposition: (composition) => void composedClassLists.push(composition),
    markCompositionUsed: () => {},
    onEndFileScope: () => {},
    getIdentOption: () => "debug",
  });
  setFileScope("css-layers.test.css.ts", "test");
  await write();
  endFileScope();
  return transformCss({
    localClassNames: [...localClassNames],
    composedClassLists,
    cssObjs,
  }).join("\n");
}

/** What stands in no layer: the sheet less its `@layer` blocks and statements. */
function unlayered(css: string) {
  let depth = 0;
  let left = "";
  for (const part of css.replace(/@layer [^{};]+;/g, "").split(/(@layer [^{}]+\{|[{}])/)) {
    if (depth === 0 && !part.startsWith("@layer")) left += part;
    if (part.endsWith("{") && (depth > 0 || part.startsWith("@layer"))) depth++;
    else if (part === "}" && depth > 0) depth--;
  }
  return left.trim();
}

describe("the cascade layers", () => {
  it("go theme, base, components, utilities", () => {
    expect(layerOrder).toBe(
      "@layer membrillo.theme, membrillo.base, membrillo.components, membrillo.utilities;",
    );
  });

  it("hold every stylesheet of the recipes, the one that shows the page aside", () => {
    const out = readdirSync(new URL("../src/styles/", import.meta.url))
      .filter((file) => file.endsWith(".css.ts"))
      .filter((file) => inLayer(recipe, `${styles}/${file}`) === null);
    expect(out).toEqual(["reveal.css.ts"]);
  });

  it("are said in order at the top of each, so any may load first", () => {
    const css = inLayer(recipe, `${styles}/button.css.ts`)!;
    expect(css.startsWith(layerOrder)).toBe(true);
    expect(css).toContain(`@layer ${layers.components} {`);
    expect(inLayer(recipe, `${styles}/base.css.ts`)).toContain(`@layer ${layers.base} {`);
    expect(inLayer(recipe, `${styles}/sprinkles.css.ts`)).toContain(`@layer ${layers.utilities} {`);
  });

  it("wrap the published sheets and Vite's alike, and nobody else's", () => {
    const layered = inLayer(recipe, `${styles}/button.css.ts`);
    const asset = (file: string) => ({ type: "asset", source: recipe, originalFileNames: [file] });
    const bundle = {
      button: asset(`${styles}/button.css.ts.vanilla.css`),
      theme: asset("/membrillo/packages/design/src/theme/modes.css.ts.vanilla.css"),
    };
    packedCssLayers().generateBundle({}, bundle);
    expect(bundle.button.source).toBe(layered);
    // In its layer already: only the order is said, or `concentric`'s sheet, loaded first, would
    // place `utilities` under `components`.
    expect(bundle.theme.source).toBe(`${layerOrder}\n${recipe}`);

    const vite = cssLayers();
    expect(vite.transform(recipe, `${styles}/button.css.ts.vanilla.css?direct`)?.code).toBe(
      layered,
    );
    expect(vite.transform(recipe, "/app/src/styles/button.css.ts.vanilla.css")).toBeNull();
  });
});

describe("a design system", () => {
  it("is wholly in the theme layer, as a class and on the page", async () => {
    const css = await written(async () => {
      const { createDesignSystem, createGlobalDesignSystem } =
        await import("../src/theme/create-design-system.ts");
      createDesignSystem({}, "mine");
      createGlobalDesignSystem();
    });
    expect(css).toContain(`@layer ${layers.theme} {`);
    expect(unlayered(css)).toBe("");
  });

  it("gives strong contrast the last word over soft, as its rule comes later", async () => {
    const css = await written(async () => {
      const { createDesignSystem } = await import("../src/theme/create-design-system.ts");
      createDesignSystem({}, "mine");
    });
    const { contrastLevel } = await import("../src/theme/modes.css.ts");
    const soft = css.lastIndexOf(`:where(.${contrastLevel.soft}) .`);
    expect(soft).toBeGreaterThan(-1);
    expect(css.indexOf(`:where(.${contrastLevel.strong}) .`)).toBeGreaterThan(soft);
  });
});
