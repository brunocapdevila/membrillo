import { layerOrder, layers } from "./src/theme/layers.ts";

/**
 * Every stylesheet of `src/styles` in its cascade layer (`src/theme/layers.ts`), so a new recipe is
 * in one with nothing to remember. On the compiled CSS, not in a wrapper of `style` and `recipe`:
 * vanilla-extract gives readable class names only to calls of its own functions. What `src/theme`
 * writes says its layer itself: `createDesignSystem` also runs in an app's build, without this.
 * An export of the workspace only, not in the published list.
 */

const byFile: Record<string, string | null> = {
  base: layers.base,
  // It answers a page's own unlayered rule, which would beat it from any layer.
  reveal: null,
  sprinkles: layers.utilities,
};

/** `css` of the stylesheet `file` (its `.css.ts`), in its layer; null for one not wrapped here. */
export function inLayer(css: string, file: string): string | null {
  const name = /[/\\]styles[/\\]([\w-]+)\.css\.ts/.exec(file)?.[1];
  if (!name || !css.trim()) return null;
  const layer = name in byFile ? byFile[name] : layers.components;
  return layer ? `${layerOrder}\n@layer ${layer} {\n${css.trimEnd()}\n}\n` : null;
}

type Bundle = Record<
  string,
  { type: string; source?: string | Uint8Array; originalFileNames?: string[] }
>;

/** For the published build (`vp pack`), after vanilla-extract's plugin. */
export const packedCssLayers = () => ({
  name: "membrillo-css-layers",
  generateBundle(_options: unknown, bundle: Bundle) {
    for (const asset of Object.values(bundle)) {
      if (asset.type !== "asset" || typeof asset.source !== "string") continue;
      const layered = inLayer(asset.source, asset.originalFileNames?.[0] ?? "");
      if (layered) asset.source = layered;
    }
  },
});

/** For Vite over the source (the showcase, the browser tests), beside vanilla-extract's plugin. */
export const cssLayers = () => ({
  name: "membrillo-css-layers",
  enforce: "pre" as const,
  transform(css: string, id: string) {
    const [file = ""] = id.split("?");
    if (!/[/\\]packages[/\\]design[/\\]src[/\\].*\.vanilla\.css$/.test(file)) return null;
    const code = inLayer(css, file);
    return code ? { code, map: null } : null;
  },
});
