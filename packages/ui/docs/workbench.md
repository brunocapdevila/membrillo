# The workbench: `@membrillo/ui/workbench`

An editor's shell for React, built from @membrillo/ui's components: the frame, a menu bar and a command palette over the app's command
registry (the shape in `src/commands.ts`), dockable panels in tab groups
and floating windows, a pan-and-zoom viewport, an inspector and a resource explorer. The view-local models are plain
data and pure functions (`dock.ts`, `windows.ts`, `viewport.ts`, `explorer.ts`, tested whole); the views draw them.
What only a layout shows is tested in real browsers (`browser/workbench/`, `vp run test:browser`): the explorer's entries scrolled under its bar, a row chosen revealed.

## The rule: pure view

Props in, callbacks out. A view keeps no app state and imports nothing of an app: the layout, the open windows, the
resources, what is chosen and what is starred belong to the app, which passes them in and is told what changed. Where
a view keeps a state of its own (the explorer's place and filter), the app can restore it (`resume`) or control it.
App models live in the app, never here.

## The shell

- **`Workbench`**: the frame, `menuBar`, `toolbar`, `statusBar` (each optional) around its children,
  usually a `DockView` with a `WindowLayer` over it. `StatusBar` (`end` for its right side) fills the last. The
  column of icons beside a sidebar is the dock's own: its rail (below), each panel's `icon`.
- **Commands.** The app's commands are a registry of the shape `CommandRegistry` (`src/commands.ts`): the workbench
  depends on that shape alone, and membrillo ships no registry: the app brings its own, any object of that shape
  (`tests/workbench/registry.ts` is a small one, for the tests). A `Command` is `id`, `title`, `run`, and optionally `category` (the palette's group), `keybinding` (`"Mod+S"`, a
  chord `"Mod+K Mod+S"`, or several; menus show the first), `when` over its context keys, `enabled()` and
  `description`: a line on what it does, shown under its title in the palette (a menu bar shows the title alone), and searched by the
  palette. The grammar, chords and labels are the registry's; the workbench keeps no command model of its own, and no app
  state: its `createStore` is private, for its own views (a drag, a header's slot).
  `CommandsProvider` hands the registry down, feeds it the window's keys (the event as it is) and keeps its `typing`
  context key from focus, read again from the focused element before each press (`isTextField`: a text input, a
  text area, anything editable), so a focused text field keeps its own keys (`Mod+Z`, Backspace, letters). A
  focused select keeps only its plain keys (no Mod, Ctrl or Alt); every chord, ⌘Z and ⌘C too, still runs commands.
  A page's keys go through **one key router** (`createKeyRouter`, `src/key-router.ts`; the provider makes its own, or
  shares one an app made and attached before as `keys`, as melidrome's world does through `Composer.Root`'s `keys`),
  in one order: what focus is on, by **key ownership**'s rule (`createKeyOwnership`, `src/key-ownership.ts`); then the
  app's **claims** (`useKeyClaim`, or `keys.claim`: a key with its press and its release, a note held, a tap that plays
  and a hold that pans, ranked: melidrome's computer keys before its transport); then the commands. Open surfaces and
  lists keep their keys; a slider, a tab list or a select keeps its arrows however focus came; any control keeps Space
  and Enter once the keyboard walked onto it (Tab, an arrow), and none after
  a click or a popup closing on it: Space and Enter there are decided before the control hears them (React Aria's
  buttons stop Space on their element), Space is never the control's, Enter only where nothing of the app's takes it.
  Every other key is heard after what focus is on, so a widget handling its own keys still does. A key a claim or the
  app took has its repeats and release too, wherever focus went; the window losing focus lets it go. Where focus goes
  is untouched: a dialog still gives focus back to its trigger. A control focus only landed on is marked
  `data-landed-focus`, and membrillo's base styles draw no keyboard ring on it. Real browsers prove it, every kind of
  control clicked or walked onto, claims and one router shared (`browser/key-ownership.test.tsx`, `vp run
test:browser` here).
  `useCommand` and `useCommandList` register commands while a component is mounted, each replacing one of its id
  (the one before answers again after); one that does not parse goes to the provider's `onError` (`console.error`).
  So does a command that fails, run from a menu, the palette or a key (unless the registry has its own `onError`);
  one no longer available when chosen does nothing. `useCommands`, `useCommandById`, `useAvailable`,
  `useAvailableIds`, `useRunCommand` and `useKeybindingLabel` read it, safely under the React Compiler: availability
  is asked again on every render, since `enabled()` may read app state the registry is not told of.
- **`MenuBar`**: `menus` as `MenuSpec`s (a label, then entries: a command by id, `commands` as a prefix of ids
  standing for every command registered under it as it comes and goes, a separator or a submenu); one open, the
  others open as the pointer moves over them.
- **`CommandPalette`**: every command, filtered as you type (category, title and description), on ⇧⌘P and F1.

## Panels

**`DockView`** draws a `Layout` (tab groups in splits, floating windows, a maximised group) and gives back every
change through `onLayoutChange`; `dock.ts` has the operations an app runs itself (`addPanel`, `revealPanel`,
`movePanel`, `floatPanel`…). Tabs are dragged to join a group, split beside it, dock along an edge or float; a line
between panels dragged with Shift keeps the proportions of the panels nested in them; F6
steps between groups. A tab closes by the × after its name, there only on the one chosen so that choosing another never closes it,
by the middle button, its menu or Delete. Given `onOpenApart`, a tab's menu also offers "Open in a new tab": the app opens the panel apart (a new browser tab of the app showing it), the layout as it was. A panel that throws while it is drawn stops alone (`PanelBoundary`): in its place
"<title> stopped working.", what was thrown and a "Try again", the rest of the app going on. It stays stopped until "Try again", whatever the app draws
around it: an app building its `panels` anew each render would otherwise run a failing panel again each time; `onPanelError` tells
the app (its own reporting; React logs it too). A `WindowLayer`'s windows do the same, with its `onError`. What throws past every panel (the shell, a provider) is held by
the app's own boundary round its root (an app framework's, not the workbench's). What went wrong is counted in a status bar
by **`ErrorsIndicator`** (`entries`, `onClear`): always there, an icon and a count in a slot of fixed width (quiet
at 0, red after), so nothing beside it moves; it opens a console above it, a row an error, newest first, with where it
came from and when, a row opening to its stack and a Copy, and Clear. It never opens by itself. Its
`panels` say what each panel is, a `PanelSpec`:

| Field        | What it does                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`      | The tab's text                                                                                                                                                                                                                                         |
| `render`     | The panel's content                                                                                                                                                                                                                                    |
| `closable`   | False keeps it open; true by default                                                                                                                                                                                                                   |
| `actions`    | The panel's own buttons (a "?", a filter) at the end of its group's tab strip while it is the active tab, before "All tabs", as a view's actions in VS Code; in floating windows and a maximised group too; not tabs: Tab reaches them after the strip |
| `whenHidden` | `keep` (the default) or `pause`: what becomes of it out of sight, below                                                                                                                                                                                |

A panel is drawn once, whatever becomes of the layout: in an element of its own, which the dock moves to the group
showing it (`Element.moveBefore` where the browser has it). Dragged to another group, split off, floated in a window
or behind a maximised group, it is not mounted again: its state, its canvas, its scrolling and its focus stay. It
unmounts when its tab is closed. What this asks of a panel:

- Out of sight (another tab active, a group folded, another maximised) it is still mounted, with no box
  (`display: none`), and `whenHidden` says what becomes of it. `keep` (the default): it goes on, and may rest by itself,
  `usePanelShown()` telling it whether it is in sight (its dock nested in a panel out of sight, it is not; outside the
  dock, `panelsInSight(layout)` lists those in sight, with what is maximised in a row or column). `pause`: its
  state, its elements and its scrolling stay, its effects stop, and start again once it is shown (React's `Activity`).
  `pause` is for a panel whose effects follow something (a clock, a subscription), never for one whose effects make what
  it must keep (a canvas's device): stopping would lose it. A header it composes (`DockPanelHeader`) goes while it pauses.
- Its React events reach the dock, not the group or the window it is in: to React it is the dock's child.
- A server's render holds no panel content: it comes with the page's own.

### Panels declared as components

`Dock` is `DockView` with its panels declared inside it, where their state is, instead of listed in `panels`:

```tsx
import { Dock } from "@membrillo/ui/workbench";

<Dock layout={layout} onLayoutChange={setLayout}>
  <SelectionProvider>
    <Dock.Panel id="scene" title="Scene">
      <Scene />
    </Dock.Panel>
    <Dock.Panel id="stats" title="Stats" whenHidden="pause" actions={<StatsHelp />}>
      <Stats />
    </Dock.Panel>
  </SelectionProvider>
</Dock>;
```

A `Dock.Panel` takes `PanelSpec`'s fields as props, its content as children, and sits anywhere below its `Dock`: in a
provider, a fragment, a component of its own, a condition. It draws its content and its `actions` itself, so both keep the
state and the context of where they are written. JSX says which panels there are, `layout` says where: a panel the
layout does not hold is closed (`addPanel` opens it), and one the layout holds that nothing declares is not drawn, and
leaves the layout with its next change. Two of one id: the first is drawn, the second told of in the console. What
else is written inside a `Dock` does not show.

### Folding and maximising

A group's header ends in its minimise and its maximise (a sidebar's has its rail to fold it by):

| Press               | What it does                                                                      |
| ------------------- | --------------------------------------------------------------------------------- |
| Minimise            | The group becomes a strip: upright in a row, flat in a column                     |
| Maximise            | It fills the dock, the others and the sidebars' rails out of sight                |
| Maximise with Shift | It fills its column, the groups above and below it there strips; the rest stays   |
| Maximise with Alt   | It fills its row, what is beside it there strips                                  |
| A press on a strip  | Opens it, at the tab pressed; beside a maximised group, it takes that one's place |

A column or a row whose groups are all strips is one itself. Double-clicking a header maximises too, with the same keys,
and a tab's menu has all three. In a dock, the same are `toggleFoldedGroup`, `toggleMaximizedGroup(layout, group, along)` and
`openGroup`; a layout keeps them as `folded`, `maximized` and `maximizedIn`.

Each split is a CSS grid, its groups and the gaps between them its tracks, and shared lines a `subgrid`; panes slide by the
grid's own transition, as long as the appearance's `motion.duration.normal`, still while a line is dragged. No size is
read in JavaScript but the split's own, as one of its lines is dragged.

### A starting layout

`layoutFrom` makes a `Layout` of two parts. The rig is its lines and the names of its areas, in the syntax of CSS's
[`grid-template`](https://developer.mozilla.org/en-US/docs/Web/CSS/grid-template); the contents are the panels that
start in each area, in tab order, flat however the rig is nested:

```tsx
import { layoutFrom } from "@membrillo/ui/workbench";

const defaultLayout = layoutFrom(
  {
    template: `"left center right" / 16rem 1fr 18rem`,
    areas: {
      center: {
        template: `
          "main"   1fr
          "bottom" 12rem
        `,
      },
    },
  },
  {
    left: ["scene", "search"],
    main: ["viewport"],
    bottom: ["console", "stats"],
    right: ["inspector"],
  },
);
```

- A size is in `fr` (a share of what is left), `rem` (it follows the page's text size) or `px`; one left out is `1fr`. A
  line dragged keeps its size's unit.
- An area's name is its group's id: what a `DockSidebar` names.
- The lines of one template are shared (`Split.linked`): `"a b" "c d"` is four views whose middle line is one, moved in
  both columns from either, and with the upright one where they cross. It rests while one of the four is folded. An
  area with a rig of its own has lines of its own.
- An area with no panel is left out, its room to the others.
- What cannot be throws, and says why: a pinwheel (no straight line divides it), an area that is not a rectangle, a panel
  in two places, contents for an area the rig does not have.

Once drawn, the user moves panels and areas alike: the two parts are only how the start is written.

### Shared panel headers

`DockPanelHeader` composes a panel's own navigation into the dock's existing
header. For an editor workspace this produces one row:

```text
Editor | Instrument patch × | Song ×                            panel actions
```

```tsx
import { DockPanelHeader } from "@membrillo/workbench";

function Workspace() {
  return (
    <DocumentTabsProvider>
      <DockPanelHeader>
        <DocumentTabs />
      </DockPanelHeader>
      <DocumentPanels />
    </DocumentTabsProvider>
  );
}
```

Place one header composition inside each panel that needs it. Membrillo owns
its host and layout; the content retains its own React context, selection,
keyboard navigation and document lifecycle. Dock tabs and document tabs are
separate adjacent tab lists: dock commands act only on the dock strip. Panel
actions remain at the end of the row, and both strips can scroll when narrow.

Each panel keeps a stable header host while inactive, hidden and inert together
with its body, so switching dock tabs does not remount its header or reset its
state. Moving, splitting, floating and maximizing move that host, with what it holds as it was.
Unmounting a composition restores the ordinary dock header. Outside a dock,
`DockPanelHeader` renders inline. Server and disconnected collection renders
also stay inline; they cannot create duplicate visible headers.

A panel's inside has a shared shape too. `PanelFrame` is its bar (the panel's own
`controls`, then `end` pushed to the far side) over its padded body; `bodyless`
lets the children fill the panel, and `PanelBody` pads one part of them.
`PanelHelp` is the "?" for a panel's `actions`: a popover saying what the panel
shows, then what to try and what to see (a `PanelHelpText`, the app's own words).
They come from `@membrillo/workbench/panel-frame`, an entry of their own, so an app
that draws its panels otherwise ships none of their styles.

```tsx
import type { PanelSpec } from "@membrillo/workbench";
import { PanelFrame, PanelHelp } from "@membrillo/workbench/panel-frame";

const runs: PanelSpec = {
  title: "Runs",
  actions: <PanelHelp panel="Runs" text={helps.runs} />,
  render: () => (
    <PanelFrame label="Runs" controls={<span>5 newest runs</span>}>
      …
    </PanelFrame>
  ),
};
```

Panel closability
remains an independent `PanelSpec.closable` policy; composing a header does not
close documents or make a persistent main editor removable.

### Sidebar regions

`DockView.sidebars` declares persistent sidebar rails. A `DockSidebar` names
its tab-group `id`, its `panels` in rail order, an optional `side` (`left` or
`right`, default `left`), its initial `width` (default 260px), and an optional
accessible `label`. Membership comes from this declaration, never from panel
width or position: a declared panel keeps its rail entry wherever it is docked.
A panel dropped into the sidebar's group joins the rail after them (its `icon`
a tile, or its title) while it stays there (`sidebarPanels`), and keeps its
tab, the way to drag it out; a panel another sidebar declares stays on that
sidebar's rail alone. Panel titles and
contents still come from `panels`.

```tsx
import { DockView, sidebarGroup, split, tabs, type DockSidebar } from "@membrillo/workbench";

const library: DockSidebar = {
  id: "library-sidebar",
  panels: ["library", "profile"],
  width: 260,
};
const sidebars = [library];
const initialLayout = {
  root: split("columns", "row", [sidebarGroup(library), tabs("editors", ["editor"])]),
  floating: [],
};

// The owner keeps layout and persists onLayoutChange as for any other dock.
<DockView layout={layout} onLayoutChange={setLayout} panels={panels} sidebars={sidebars} />;
```

A panel with an `icon` (`PanelSpec.icon`, `Composer.Panel`'s `icon`) is a tile in
the rail, its title the tile's tooltip, the panel shown the tile filled; one
without writes its title down the rail.

The rail is the sidebar's only list of its panels: its group draws no tab
strip (the same panels would be listed twice), and its header keeps a row
only for the active panel's `actions` or a header it composes. A panel that
is not the sidebar's, dropped into its group, brings the strip back.

Clicking the active rail entry folds its region; clicking another opens that
panel. Folding keeps content mounted and retains the resized width in the
ordinary `Layout`, so `serializeLayout` / `parseLayout` need no sidebar-specific
storage. Rails use keyboard-accessible buttons with expanded state, and remain
available when a sidebar's tabs are all closed. Entries whose panels are not
registered are omitted.

A sidebar's panel moved elsewhere (by a command, or a layout kept from before)
keeps its declared membership: choosing its rail entry returns it to its home
region, without folding the editor or an unrelated fixed-size panel. If the
region was removed entirely, reopening recreates it on its declared edge at
its initial width. A maximized group hides the rails; reopening through a
command exits maximization. Region ids must be unique in the layout, and a
panel belongs to one declaration.

The pure operations `showSidebarPanel`, `toggleSidebarPanel` and
`sidebarPanelIsOpen` are available for commands and other compositions.

A dock that is one editor's parts, nested in a panel of the app's (an asset's
tab), is drawn with `variant="sections"`: a group's header is a quiet heading
(small, uppercase, muted, no ×; Delete and its menu still close a tab), a lone
part that does not fold with nothing in its header has no header at all, and
a column's parts stack from the top as an accordion, each as tall as its
content (no line between them; squeezed, a part scrolls), the room left below
the last; with `foldable` a part folds by a click anywhere on its heading or
Enter/Space on its tab.

`WindowLayer` and `Window` are free-floating windows of their own (`createWindowStore`, `openWindowIn`).

## Views

- **`Viewport`**: a world that pans and zooms over a grid; `view` controlled or `defaultView`, `bounds` to fit,
  `overlay` for screen-space content (a host wanting world-space gizmos there lays gizmundo's out through an `orthographic` camera made from the view), `grid`, `controls`, `panWithPrimary`.
- **`ViewGizmoControls`**: the buttons beside a 3D view's axes gizmo (gizmundo's `viewAxes`): the projection
  (a frustum icon for perspective, a box for orthographic; `data-projection` says which) and the floor's grid (its button only where `onFloor` is given), `deep` false for a flat view (both off). Pure: the host switches its
  camera and keeps the choice (motas' viewport, Genome Studio's), places the row with `className`, and adds buttons of its own after them (`children`).
- **`ViewOverlay`** and **`CursorMark`**: a layer over a surface for marks at points of it, which takes no
  pointer (what is under it is clicked through), and someone else's pointer on it: an arrow at `x`, `y`, their
  `name` beside it, in their `color`. Pure: who is where is the host's (milundo-composer's `Composer.Cursors`).
- **`Inspector`**: `schema` (`Property`s) over the selected `objects`, mixed values shown as such, `onChange(key,
update)` applied to each.
- **`ResourceExplorer`**: a simplified Finder over an app's `Resource`s in `locations` and folders: grid, list or
  tree, a filter, back and forward, favorites and recent from the app's `shelf`; `grouped`, a list's resources under a
  folding heading per kind (folders first, no Kind column). `ResourceExplorerDialog` is the
  same in a modal (an app's Open…). Narrow (its own width under 40rem, as in a dock's side panel), its bar is
  two rows: the filter and the views as a menu, then back, forward and the path; a tile found by the filter
  says its folder on one line, cut at its start. After the filter, a funnel offers the resources' kinds
  (`Resource.kind`, each with its count and the icon `iconOf` gives its first), several at once, shown as
  chips; kinds filter as words do, and stay when the explorer goes elsewhere. What is chosen while it
  filters stays chosen, and once nothing filters it is shown again where it is, the tree unfolded to it. The tree's rows touch, a hairline down each level; a type's
  icon (`iconOf`) sits bare, a picture keeps its box; a row's actions and its empty star show
  when the row is pointed at, chosen or focused (always on a touch screen), a star that is on
  always. The columns' rows are drawn the same (a folder by its icon, a `›` at its end), each
  column as wide as what it lists; in a row a name keeps its whole width and the app's detail
  after it is cut first. A resource another carries (`within`, its carrier's key: a scene's baked light) is under
  its carrier, behind a chevron on its row or at the end of its tile's name, unfolded as a folder is (the session's
  `expanded`): indented in the tree and the list, on the well's ground after its carrier in the grid, right after it
  in a column; found by the filter, it is listed as any. The explorer's own props:

| Prop                        | What it does                                                                                                                                                                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onOpen`, `onDelete`        | A resource opened (double click, Enter, the foot's button), or deleted where `canDelete` lets it                                                                                                                                                          |
| `onToggleFavorite`          | A star toggled; the app keeps the `shelf`                                                                                                                                                                                                                 |
| `fill`                      | Fills its container (a dock panel) instead of a dialog's size; false by default                                                                                                                                                                           |
| `places`                    | The sidebar of places (favorites, recent, locations); true by default. Hidden, a Places menu in the top bar reaches them all                                                                                                                              |
| `selected` + `onChoose`     | The chosen resource, controlled: while `selected` differs from the choice, the explorer goes to it (unfolds the tree, or goes to its folder) and scrolls it into sight; `onChoose(resource or undefined)` tells each hand choice for the app to echo back |
| `pictureOf`, `detailOf`     | A resource's picture (a URL), and more of it drawn under its name (the app's badges, a size, live numbers)                                                                                                                                                |
| `resume`, `onSessionChange` | Its place, view, filter, open folders and scroll, to restore when it opens again                                                                                                                                                                          |
| `className`                 | A class on its root, which carries `data-explorer`                                                                                                                                                                                                        |

The membrillo site's workbench (`membrillo/apps/website`, the Workbench play) uses every part, and `vp run check:ui`
drives it in a browser.

## Explorer composer and model

`Explorer.Root` provides the browser through `useExplorer()`. Consumers arrange
`Frame`, `Toolbar`, `Navigation`, `Breadcrumbs`, `Search`, `ViewPicker`, `Places`,
`Actions`, `Content`, `View`, `Builtin`, `Columns` and `Footer` through their own tree.
`Actions` renders the current selection's shared three-dot menu; `DialogFrame`
provides modal chrome for consumer compositions. `loading` preserves model
selection while asynchronous resource lists are pending.
`View({ id, label, children })` registers through context, including inside
consumer wrappers. Custom ids are supported; consumers choose the set of
visualizations. `ResourceExplorer` and `ResourceExplorerDialog` are default
compositions with grid, list, tree and columns.

The context exposes resources, entries, selection, activation, favorites (and `star`, a
resource's star as a row draws it),
shared presentation/action callbacks and drag moves. `ExplorerColumns` is an
extension implemented against this public context. Its ancestor columns,
keyboard focus, shared item actions, drag moves and versioned scroll state
use the same browser as the other visualizations. A column's edge is dragged to the width
wanted (arrows too, a double click or Enter gives the column back the width of what it
lists); widths are kept in the session's `viewState`, by depth. In columns `Explorer.Preview`
draws nothing until something is chosen. The sidebar and the preview are resized the same way.

`createExplorerModel` is also available without React from
`@membrillo/workbench/explorer-model`. It owns history, choice and multiple
selection, filtering, expansion and registered views through stable snapshots
and subscriptions. It does not access the DOM or storage. `Explorer.Root`
accepts an external `model`; unmounting the provider leaves that model usable.
Sessions accept custom view ids, optional multiple selection and versioned
`viewState`; legacy sessions remain valid. A missing restored view falls back
to an available one. Transient StrictMode unregistration preserves the view.

## References

Outside:

- [VS Code's workbench](https://code.visualstudio.com/docs/getstarted/userinterface): the menu bar, command palette,
  activity bar, and a view's actions in its title.
- [Dockview](https://dockview.dev/) and Unity's editor: tab groups that split, dock along edges and float.
- macOS Finder: the explorer's places, path, views and back and forward.

Our docs:

- [@membrillo/ui](../README.md): the components it is built from.
