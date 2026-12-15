# membrillo

> **Beta.** membrillo is young and its API still moves: a 0.x release may change or remove what you use. Pin the exact version you build on.

**A UI library for building tools and editors.** Inspectors, timelines, node editors, asset browsers, settings
panels: the dense, keyboard-driven interfaces a creative tool is made of, themed in one place and accessible out of
the box.

![The showcase: every component, in dark mode](docs/showcase-dark.png)

[**Open the showcase**](https://brunocapdevila.github.io/membrillo/): every token and component, under any theme,
colour mode and density, with a live design-system editor.

## Why membrillo

- **Made for tools.** Number fields you drag to scrub, knobs, faders, level meters, vector fields, resizable split
  views, trees, tables with resizable columns, menus with shortcuts, context menus, command-ready toolbars. Density
  goes from compact to comfortable without a line of CSS.
- **Accessible by default.** Behaviour, keyboard and screen reader support come from
  [React Aria](https://react-spectrum.adobe.com/react-aria/). Text meets WCAG AA contrast on every surface, controls
  grow to 24px on touch screens, motion stops for those who ask for less.
- **Zero-runtime styles.** The look is [vanilla-extract](https://vanilla-extract.style/): typed recipes compiled to
  plain CSS files and CSS variables. A page ships the CSS of the components it uses, and nothing is computed at
  runtime.
- **Your own design system.** Every colour is generated in OKLCH from a few seeds (hues, chroma, tint), light and
  dark in one `light-dark()` pair. Change a seed and the whole palette, surfaces and shadows follow. Start from one
  of 23 presets or make your own.
- **AI native.** One documented way to do each thing, typed props and recipes, plain names, and an
  [AGENTS.md](AGENTS.md) that tells a coding agent the rules. Tune a theme in the showcase, press
  **Copy as code**, and hand the result to your agent or paste it in your app.

## Two packages

| Package                                | What it is                                                                                                                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@membrillo/design`](packages/design) | The design system without a framework: tokens, themes, colour modes, density, and a vanilla-extract recipe for every component. Usable from plain HTML.                                   |
| [`@membrillo/ui`](packages/ui)         | The React components: React Aria's behaviour wearing design's recipes. Pure views: props in, callbacks out, no app state. `@membrillo/ui/workbench` is an editor's shell built from them. |

## Quick start

```sh
npm install @membrillo/design @membrillo/ui react react-dom
```

```tsx
import "@membrillo/design/base";
import { colorMode } from "@membrillo/design/theme";
import { stockTheme } from "@membrillo/design/theme/stock";
import { Button, NumberField, Slider } from "@membrillo/ui";
import { createRoot } from "react-dom/client";

// A theme and a colour mode on an ancestor: everything inside wears them.
document.body.classList.add(stockTheme, colorMode.system);

createRoot(document.getElementById("app")!).render(
  <>
    <NumberField label="Speed" defaultValue={1.5} step={0.1} />
    <Slider label="Opacity" defaultValue={70} />
    <Button intent="primary">Apply</Button>
  </>,
);
```

Any bundler that takes CSS imports works (Vite does). The packages are on the `next` tag while the API settles.

## Make it yours

A theme is a class. Make one from seeds in a `.css.ts` file, and set it on any element: one subtree can wear a
different theme than the page.

```ts
// theme.css.ts
import { createDesignSystem } from "@membrillo/design/theme";

export const forest = createDesignSystem({
  seeds: { accentHue: 150, accentChroma: 0.14, neutralHue: 140, neutralChroma: 0.01 },
  radius: { sm: "4px", md: "6px", lg: "10px", xl: "14px" },
});
```

Anything left out falls back to the stock tokens. A theme of your own needs vanilla-extract's plugin for your
bundler (`@vanilla-extract/vite-plugin` for Vite). Or skip the code: open **Customize** in the showcase, tune it
live, and **Copy as code**.

Presets ship ready-made: Workbench, Pro, Glyph, Quince, Field guide, Liquid, High contrast, Hardware, Blueprint,
Arcade, Dusk, and editor classics (One Dark, Dracula, GitHub, Night Owl, Tokyo Night, Catppuccin, Ayu, Nord, Gruvbox,
Solarized, Rider, Zed). `@membrillo/design/presets/lazy` loads only the one picked.

## Feature set

**Theming**: OKLCH palettes from seeds · light, dark and system modes · compact, regular and comfortable density ·
layered shadows with a top-edge highlight in dark mode · tonal surfaces with concentric corners · glass and backdrop
tokens · 23 presets, lazily loaded · an appearance store that keeps a user's theme, mode and density.

**Components** (`@membrillo/ui`):

- **Actions**: `Button` (primary, secondary, ghost, danger; xs to lg), `Toggle`, `ToggleGroup`, `Toolbar`, `Link`, `Kbd`
- **Menus**: `Menu`, `Submenu`, `MenuItem` with shortcut and description, `SearchMenu`, `ContextMenu`
- **Fields**: `TextField`, `NumberField` (drag to scrub, steppers, presets), `SearchField`, `TextArea`, `Select`,
  `ComboBox`, `TokenField`, `VectorField` (mixed values for a selection)
- **Controls**: `Checkbox`, `Switch`, `Radio`, `Slider`, `Knob`, `Fader`, `LevelMeter`, `Meter`, `ProgressBar`, `Spinner`
- **Collections**: `ListBox`, `GridList` with drag and drop, `Table` with resizable columns, `Tree`, `NavigationTree`, `TagGroup`
- **Layout**: `Panel` (bordered, borderless, elevated, nested), `SplitView`, `Tabs`, `Foldout`, `Breadcrumbs`
- **Overlays**: `Popover`, `Dialog`, `Modal`, `Tooltip`, toasts
- **Colours and dates**: colour pickers, date and time fields, calendars and ranges, `DropZone`

**The workbench** (`@membrillo/ui/workbench`, [its guide](packages/ui/docs/workbench.md)): an editor's frame with a
menu bar, a command palette and keyboard shortcuts over your app's own command registry · dockable panels in tab
groups that split, dock along edges, float, fold and maximise, their layout saved and restored · floating windows ·
a pan-and-zoom viewport with gizmo controls · an inspector · a resource explorer (list, grid and columns, places,
search, drag and drop) · panel error boundaries and an errors indicator.

Everything else React Aria offers (`Virtualizer`, `Autocomplete`, `useListData`…) is re-exported, so an app reaches it
all through one package.

## Working on membrillo

```sh
vp install
vp run showcase   # the showcase, live
vp check          # format, lint, types
vp test run       # the tests
vp run build      # each package's published build
```

[Vite+](https://viteplus.dev) (`vp`) is the toolchain, pnpm the package manager. Pull requests are welcome:
[CONTRIBUTING.md](CONTRIBUTING.md). Releases: [RELEASING.md](RELEASING.md).

## License

MIT, see [LICENSE](LICENSE).
