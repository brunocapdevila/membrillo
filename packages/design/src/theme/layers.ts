/**
 * membrillo's cascade layers, lowest first. An app's own styles, in no layer or in one it orders
 * after `membrillo`, win over all of them, whatever their selectors weigh and whatever order the
 * sheets load in. `theme` is first, so a sheet with a theme alone (an app's own
 * `createDesignSystem`), loaded before the rest, already has the order right.
 */
export const layers = {
  /** The tokens' values: themes, colour modes, densities, contrast, structure. */
  theme: "membrillo.theme",
  /** The page's base styles, `@membrillo/design/base`. */
  base: "membrillo.base",
  /** Every component's recipe. */
  components: "membrillo.components",
  /** Classes put on top of a recipe: sprinkles, `concentric`. */
  utilities: "membrillo.utilities",
} as const;

/** A style's rule in the `theme` layer, for a `.css.ts`. */
export const inThemeLayer = <Rule extends object>(rule: Rule) => ({
  "@layer": { [layers.theme]: rule },
});

/** The statement that sets their order: every sheet of ours opens with it, so any may load first. */
export const layerOrder = `@layer ${Object.values(layers).join(", ")};`;
