# @membrillo/design

The membrillo design system without a framework: themeable tokens, recipes and sprinkles, as class names and CSS variables.

Import a recipe by its own file (`@membrillo/design/styles/button`), not the `./styles` barrel: with vanilla-extract every imported `.css.ts` ships its CSS. `./presets` is data only; `./presets/themes` builds every theme class at once, `./presets/lazy` loads only the one picked. An app's look, theme, mode and density are `./appearance`'s `createAppearance`.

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

## References

- [vanilla-extract](https://vanilla-extract.style/)
