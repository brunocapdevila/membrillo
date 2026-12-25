# @membrillo/ui

> **Beta.** membrillo is young and its API still moves: a 0.x release may change or remove what you use. Pin the exact version you build on.

membrillo's components for React: React Aria Components given @membrillo/design's look. Behaviour, keyboard and
accessibility come from React Aria; the look comes from the recipes of `@membrillo/design/styles/*`, one per component,
so a page ships the CSS of what it uses only.

## The rule: pure view

A component takes props and calls back. It keeps no app state and imports nothing of an app (no milundo, no
melidrome): what is chosen, open or saved belongs to the caller, as a controlled prop or a callback. A component
holds UI state of its own only where React Aria does (a menu open, a field's text while typed), and every such state
can be controlled instead.

## What is in it

Most components are React Aria's of the same name, with the same props, plus a few of their own:

| Component                                                                                                     | Its own props                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                                                                                                      | `intent` (`primary`, `secondary`, `ghost`, `danger`), `size` (`xs` to `lg`), `iconOnly`                                                                                                                                                                                                                                                                  |
| `Menu`, `MenuTrigger`, `Submenu`, `MenuSection`, `MenuSeparator`, `SearchMenu`                                | A submenu inherits its menu's `onAction`; `MenuSection` has a `title`; `SearchMenu` puts a quick filter over its results (`filterLabel`)                                                                                                                                                                                                                 |
| `MenuItem`                                                                                                    | `shortcut` (shown at the end, "⌘S"); `description`: a second, muted line under the label, read out as the item's description (its `aria-describedby`); on a focused item it takes the accent fill's text colour, at AA like the label                                                                                                                    |
| `ContextMenu`                                                                                                 | `menu(target)`: the Menu to open on right-click, Shift+F10 or the Menu key, given the element it opened on                                                                                                                                                                                                                                               |
| `ItemMenu`, `ActionMenu`, `menuHost`                                                                          | What an item offers, the same by its ⋯ and by a right-click on it. Put `{...menuHost}` on the item and, last in it, an `itemEnd` box (`@membrillo/design/styles/item-menu`) with an `ItemMenu` before what stays there (badges): the ⋯ takes no room, shows as the item is pointed at, and says there is a menu; an item with a right-click menu has one |
| `Popover`, `DialogTrigger`, `Dialog`, `DialogBody`, `Modal`, `Tooltip`, `toasts` and `Toasts`                 | `DialogBody` has a `title` and `actions` at its foot; `toasts.add({ title, description })` from anywhere, `<Toasts />` once                                                                                                                                                                                                                              |
| `TextField`, `NumberField`, `SearchField`, `TextArea`, `Select`, `ComboBox`, `TokenField`, `VectorField`      | `label`, `description`, `errorMessage`; `NumberField` drags to scrub and has `steppers`, and `presets` (only those values, − and + to the next); `VectorField` edits a vector, with `mixed` axes for a selection                                                                                                                                         |
| `Checkbox`, `Switch`, `Radio(Group)`, `CheckboxGroup`, `Slider`                                               | `label` on the groups                                                                                                                                                                                                                                                                                                                                    |
| `Tabs`, `Toggle`, `ToggleGroup`, `Toolbar`, `Breadcrumbs`, `Tree`, `NavigationTree`, `Foldout`, `Link`, `Kbd` | `Foldout` is a titled section that folds; a `Tree` draws its nesting in the app's look (`InspectorLookContext`: threaded discs on guide lines by default), as the object inspector does, every other row a shade apart as Blender's outliner                                                                                                             |
| `ListBox`, `GridList`, `Table`, `TagGroup`                                                                    | membrillo's rows and cells; `TableContainer` makes columns resizable                                                                                                                                                                                                                                                                                     |
| `Panel`, `SplitView`                                                                                          | `Panel`: `variant` (`bordered`, `borderless`, `elevated`), `padding`, `radius`, nesting depth from its context; `SplitView`: `direction`, controlled `panes` (sizes, collapsed)                                                                                                                                                                          |
| Colours, dates, `ProgressBar`, `Meter`, `Spinner`, `DropZone`                                                 | As React Aria's                                                                                                                                                                                                                                                                                                                                          |

Toggles in a column swept as Photoshop's layer eyes (`eye-drag.ts`, headless): `startEyeDrag` flips the one pressed and
sets every one a drag passes over alike, those between included; `eyeDragging` follows the pointer by an attribute
naming each toggle's row (`data-eye`, or another for another column), no native drag starting meanwhile;
`startsEyeDrag` says which presses start one (a mouse's or a pen's, never a touch's or a screen reader's). The motas
editor's systems' eyes and Genome Studio's Scene panel (eye, padlock) sweep with it.

React Aria's parts with no look of their own (`Autocomplete`, `Virtualizer`, `useFilter`, `useListData`, `Key`,
`Selection`…) are re-exported as they are, so an app reaches everything through this package, and `PortalProvider`
keeps a themed subtree's overlays inside it.

Every component is shown in the showcase (`apps/showcase`, `vp run showcase`).

## The workbench

`@membrillo/ui/workbench` is an editor's shell made of these components: a frame, a menu bar and a command palette
over the app's command registry, dockable panels and floating windows, a viewport, an inspector and a resource
explorer. It brings no command model of its own: the app passes any registry of the shape in
`src/workbench/commands.ts`. See [its guide](docs/workbench.md).

## Outside this repository

Published with `@membrillo/design`: built JavaScript and declarations, each
component's styles as CSS files its module imports, so any bundler that takes CSS imports (Vite does) ships them.

```ts
import "@membrillo/design/base";
import { colorMode } from "@membrillo/design/theme";
import { stockTheme } from "@membrillo/design/theme/stock";
import { Button } from "@membrillo/ui";

// A theme and a colour mode on an ancestor: the mode's `color-scheme` is what the theme's light and
// dark colours read once a build lowers `light-dark()` (Vite does), so without it they are empty.
document.body.classList.add(stockTheme, colorMode.system);
```

React 19 is a peer. React Aria comes as a dependency, unpatched: the repository's patch (`patches/`: a tree's rows
each drawn again only for what they show) does not travel with the package.

## References

Outside:

- [React Aria Components](https://react-spectrum.adobe.com/react-aria/components.html): the behaviour, keyboard and
  accessibility of every component here.
- [WCAG 2.2 contrast (minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): AA, the bar for
  text on every surface and fill.

Our docs:

- [@membrillo/design](https://github.com/brunocapdevila/membrillo/tree/main/packages/design): the tokens and recipes
  these components wear.
- [The workbench](docs/workbench.md) (`@membrillo/ui/workbench`): the editor shell built from them.
