# membrillo: notes for coding agents

Read this before building an interface with membrillo or changing it.

## Using membrillo in an app

- Set up once: `import "@membrillo/design/base"`, then a theme class and a colour mode on an ancestor:
  `document.body.classList.add(stockTheme, colorMode.system)`. Without the colour mode, colours are empty.
- Take components from `@membrillo/ui`, never React Aria directly: everything React Aria has is re-exported, the
  styled ones under the same names and props.
- Components are pure views: pass the value and a callback (`value` + `onChange`, `selectedKeys` +
  `onSelectionChange`). Keep app state in the app.
- Style your own layout with the theme's variables (`vars` from `@membrillo/design/theme`), never raw colours or
  pixel sizes: `vars.color.fg`, `vars.color.surface["1"]`, `vars.space["4"]`, `vars.radius.md`. Then theme, mode and
  density changes reach your code too.
- Import a recipe by its own file (`@membrillo/design/styles/button`), never the `@membrillo/design/styles` barrel:
  each imported `.css.ts` ships its CSS.
- A theme of the app's own is `createDesignSystem({ seeds, ...tokens })` in a `.css.ts` file. Prefer seeds
  (`accentHue`, `neutralHue`, `accentChroma`…) over setting colours one by one: the palette stays consistent and AA.
- Labels belong on the field (`label`, `description`, `errorMessage`), not in separate text: that is what screen
  readers announce.
- An editor's shell is `@membrillo/ui/workbench` (`Workbench`, `DockView`, `MenuBar`, `CommandPalette`…). Its menus,
  palette and shortcuts read the app's command registry, handed to `CommandsProvider`: membrillo has none, the app
  brings any object of the shape `CommandRegistry` (`packages/ui/src/workbench/commands.ts`). The dock's layout is
  the app's too: keep it, pass it in, save what `onLayoutChange` gives.

## Changing membrillo

- `packages/design`: tokens, themes, and every component's recipe. `packages/ui`: the components. A component's look
  is its recipe in design; ui keeps no styles of its own (a `.css.ts` in ui would compile a second theme contract).
- A new component: its recipe in `packages/design/src/styles/<name>.css.ts` (and its entry in design's
  `vite.config.ts` pack list comes from that folder), the component in its family's folder of `packages/ui/src` (`actions`, `inputs`, `collections`, `navigation`,
  `layout`, `overlays`, `feedback`, `icons`; `look` the helpers every component shares; `workbench` the editor shell,
  `@membrillo/ui/workbench`, its styles design's `styles/workbench*.css.ts`), exported from
  `packages/ui/src/index.ts`, and shown in `apps/showcase`.
- Text on every surface and fill holds WCAG AA (4.5:1); `packages/design/tests` checks the presets.
- Before a pull request: `vp check`, `vp test run`, `vp run build`. See the change in `vp run showcase`.
