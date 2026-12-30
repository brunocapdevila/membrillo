# @membrillo/design

> **Beta.** membrillo is young and its API still moves: a 0.x release may change or remove what you use. Pin the exact version you build on.

The membrillo design system without a framework: themeable tokens, recipes and sprinkles, as class names and CSS variables.

Import a recipe by its own file (`@membrillo/design/styles/button`), not the `./styles` barrel: with vanilla-extract every imported `.css.ts` ships its CSS. `./presets` is data only; `./presets/themes` builds every theme class at once, `./presets/lazy` loads only the one picked. An app's look, theme, mode and density are `./appearance`'s `createAppearance`.

## Cascade layers

Every style is in a cascade layer, so your own wins without `!important`, a doubled selector or an import order: a plain class (`style({ width: "auto" })`) beats a component's recipe, its hovered and selected states too. Lowest first: `membrillo.theme` (themes, `createDesignSystem`'s included, colour modes, densities), `membrillo.base` (`./base`), `membrillo.components` (the recipes) and `membrillo.utilities` (sprinkles, `concentric`).

A style in no layer beats every layered one, so rules for bare elements (`button { … }`, a reset, another library's) must go in a layer under membrillo's, or they restyle its components. Say the order once, before any stylesheet:

```html
<style>
  @layer reset, membrillo, app;
</style>
```

`app` is optional: styles in no layer already win. Two rules win from their layer on purpose, being `!important`: `[hidden]` is hidden, and a control focus only landed on draws no ring. One is in no layer: `html body` is visible again once the styles load, for a page that hides it until then.

## A button of your own colour

An app's plain `background` on a button wins over its hovered and pressed ones too, so the button stops answering the pointer. Give a solid button (`primary`, `danger`) its fill instead, and every state follows from it:

```ts
import { buttonFill } from "@membrillo/design/theme";

export const pill = style({ vars: buttonFill({ ground: "#1b1a17", ink: "#fffdf8" }) });
```

Hovered and pressed, the fill gets a little darker, as the theme's do, or lighter where it is near black. Start the two colours from a contrast of 7:1 and they hold 4.5:1 in both; light text on a fill that is not near black can start from 4.5:1. On an element around several buttons, it fills all the solid ones in it.

## Corners

Every rounded corner is drawn in the theme's `corner.shape` (CSS `corner-shape`: stock `squircle`; `round`, `bevel`, any `superellipse(…)`), on every element, where the browser draws it; `corner.scale` multiplies every radius there (stock 1.5, as a squircle's corner reads smaller than a circle's). A theme sets them as any token (`createDesignSystem({ corner: { shape: "round" } })`); one setting `shape` alone gets scale 1, or 1.5 for `squircle`. Circles and capsules (`radius.full`, `50%`) stay round through `roundCorners(radius)`; an app's own does the same. Without `corner-shape`, round corners at the radius given.

## Entry points

- `@membrillo/design/theme` → `./src/theme/index.ts`
- `@membrillo/design/theme/stock` → `./src/theme/stock.css.ts`
- `@membrillo/design/theme/tokens`, `/theme/palette`, `/theme/contrast` → `./src/theme/tokens.ts`, `palette.ts`, `contrast.ts`: the tokens as plain data, no stylesheet, for a script in Node (melidrome's API reference takes its colours from them)
- `@membrillo/design/styles` → `./src/styles/index.ts`
- `@membrillo/design/styles/focus` → `./src/styles/focus.ts`
- `@membrillo/design/styles/states` → `./src/styles/states.ts`
- `@membrillo/design/styles/*` → `./src/styles/*.css.ts`
- `@membrillo/design/base` → `./src/styles/base.css.ts`
- `@membrillo/design/presets` → `./src/presets/presets.ts`
- `@membrillo/design/presets/themes` → `./src/presets/presets.css.ts`
- `@membrillo/design/presets/lazy` → `./src/presets/lazy.ts`
- `@membrillo/design/appearance` → `./src/appearance/appearance.ts`
- `@membrillo/design/native` → `./src/native.ts`

## Layout

- `src/`: the source
- `tests/`: tests run in Node by the root suite (`vp test`)

## Outside this repository

Published with `@membrillo/ui` (see `membrillo/RELEASING.md`): every entry above built into `dist/`, each
`.css.ts` compiled by vanilla-extract into a CSS file its module imports. An app sets a theme class and a colour
mode on an ancestor (`stockTheme`, `colorMode.system`): without the mode, a build that lowers `light-dark()`
leaves the theme's colours empty. `createDesignSystem` and `createGlobalDesignSystem` make a theme of the app's
own, called from the app's own `.css.ts`: that app needs vanilla-extract's bundler plugin.

## References

- [vanilla-extract](https://vanilla-extract.style/)
