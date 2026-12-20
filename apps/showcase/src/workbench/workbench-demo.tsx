import {
  Button,
  HierarchyIcon,
  InspectorIcon,
  SearchIcon,
  DialogBody,
  DialogTrigger,
  Modal,
  Popover,
  TextField,
  Toggle,
  ToggleGroup,
  toasts,
} from "@membrillo/ui";
import {
  addPanel,
  cascadeRects,
  CommandPalette,
  type Command,
  CommandsProvider,
  createWindowStore,
  detectPlatform,
  dockPanel,
  Dock,
  floatPanel,
  focusedPanel,
  groupOf,
  layoutFrom,
  type DockSidebar,
  type Layout,
  MenuBar,
  type MenuSpec,
  openWindowIn,
  parseLayout,
  type Rect,
  removePanel,
  revealPanel,
  serializeLayout,
  sidebarOf,
  StatusBar,
  tileRects,
  toggleCollapsedNode,
  toggleMaximizedGroup,
  useCommandList,
  useKeybindingLabel,
  WindowLayer,
  Workbench,
} from "@membrillo/ui/workbench";
import { useEffect, useMemo, useState } from "react";
import { createRegistry } from "./registry.ts";
import { AssetsPanel } from "./workbench-assets.tsx";
import { SceneInspector, SceneTree, SceneViewport } from "./workbench-scene.tsx";
import * as css from "./workbench-demo.css.ts";

/**
 * A whole editor built from membrillo: switch between a code editor's layout and a scene editor's.
 * Drag tabs to rearrange, drop one on nothing to float it. ⇧⌘P lists every command. Its theme, mode
 * and density are the showcase's, picked in its header.
 */

// The left sidebar: its panels' icons in the rail beside it, the one shown filled; that one again folds it.
const side: DockSidebar = { id: "side", panels: ["explorer", "search", "inspector"], width: 260 };
const sidebars = [side];

// A code editor: files in a fixed sidebar, editors centre, console in a fixed bottom panel.
const codeLayout = (): Layout =>
  layoutFrom(
    {
      template: `
        "side editors" 1fr
        "side bottom"  12rem
        / 16rem 1fr
      `,
    },
    {
      side: side.panels,
      editors: ["scene", "assets"],
      bottom: ["console", "problems"],
    },
  );

// A scene editor: scene tree left, viewport centre, inspector right, assets below.
/** Four groups on one template: the line across is one, in both columns. */
const fourLayout = (): Layout =>
  layoutFrom(
    {
      template: `
        "view     assets"  3fr
        "explorer console" 2fr
        / 1fr 1fr
      `,
    },
    {
      view: ["scene", "inspector"],
      assets: ["assets"],
      explorer: ["explorer", "search"],
      console: ["console", "problems"],
    },
  );

const sceneLayout = (): Layout =>
  layoutFrom(
    {
      template: `
        "side view   right" 3fr
        "side bottom right" 1fr
        / 15rem 1fr 18rem
      `,
    },
    {
      side: ["explorer", "search"],
      view: ["scene", "assets"],
      bottom: ["console", "problems"],
      right: ["inspector"],
    },
  );

/** The tab commands: id, title, keybinding, and what each does to the layout. */
const tabCommands: [string, string, string, (layout: Layout, panel: string) => Layout][] = [
  ["close", "Close tab", "Mod+K W", removePanel],
  [
    "maximize",
    "Maximise or restore its group",
    "Mod+K M",
    (layout, panel) => toggleMaximizedGroup(layout, groupOf(layout, panel)!.id),
  ],
  [
    "float",
    "Float tab in a window",
    "Mod+K F",
    (layout, panel) => floatPanel(layout, panel, { x: 120, y: 80, width: 380, height: 280 }),
  ],
  ["dock", "Dock tab in the main area", "Mod+K D", dockPanel],
];

const storageKey = "membrillo-showcase.workbench.layout";

/** Layouts saved by name, as `serializeLayout` text. */
const savedKey = "membrillo-showcase.workbench.saved-layouts";

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    // No storage: nothing was kept.
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable: the value just is not kept.
  }
}

/** The last layout, read back for the panels this app has; an older version's too. */
function loadLayout(): Layout {
  const saved = readStorage(storageKey);
  return (saved && parseLayout(saved, panelIds)) || codeLayout();
}

function loadSaved(): Record<string, string> {
  try {
    return JSON.parse(readStorage(savedKey) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

/** The panels there are; the layout says where. */
const panelIds = ["explorer", "search", "scene", "inspector", "assets", "console", "problems"];

// Made once: a new element each render would draw the dock again.
const icons = { scene: <HierarchyIcon />, search: <SearchIcon />, inspector: <InspectorIcon /> };

const DemoPanels = () => (
  <>
    <Dock.Panel id="explorer" title="Scene" icon={icons.scene}>
      <div className={css.pad}>
        <SceneTree />
      </div>
    </Dock.Panel>
    <Dock.Panel id="search" title="Search" icon={icons.search}>
      <div className={css.pad}>
        <TextField aria-label="Search" placeholder="Search assets…" />
      </div>
    </Dock.Panel>
    <Dock.Panel id="scene" title="Viewport">
      <SceneViewport />
    </Dock.Panel>
    <Dock.Panel id="inspector" title="Inspector" icon={icons.inspector}>
      <SceneInspector />
    </Dock.Panel>
    <Dock.Panel id="assets" title="Assets">
      <AssetsPanel />
    </Dock.Panel>
    <Dock.Panel
      id="console"
      title="Console"
      // Its own button, in the tab strip while it is the active tab.
      actions={
        <DialogTrigger>
          <Button size="xs" intent="ghost" iconOnly aria-label="About the console">
            ?
          </Button>
          <Popover placement="bottom end">
            <DialogBody title="Console" className={css.help}>
              What the world said, newest last. Its "?" sits in the tab strip: a panel's actions,
              shown while its tab is the active one.
            </DialogBody>
          </Popover>
        </DialogTrigger>
      }
    >
      <pre className={css.log}>
        {"[12:00:01] world loaded: 64×64×16, 3 materials\n"}
        <span className={css.warn}>{"[12:00:02] water: 12 cells over capacity, clamped\n"}</span>
        {"[12:00:02] steps at 60 Hz, 0.8 ms each\n"}
        <span className={css.error}>{"[12:00:05] river.material: 'tint' expects a colour\n"}</span>
      </pre>
    </Dock.Panel>
    <Dock.Panel id="problems" title="Problems">
      <pre className={css.log}>1 error, 1 warning</pre>
    </Dock.Panel>
  </>
);

const menusFor = (saved: string[]): MenuSpec[] => [
  {
    label: "File",
    items: [
      { command: "file.new" },
      { command: "file.save" },
      { separator: true },
      { command: "window.about" },
    ],
  },
  {
    label: "View",
    items: [
      {
        label: "Layouts",
        items: [
          { command: "layout.code" },
          { command: "layout.scene" },
          { command: "layout.four" },
          ...(saved.length ? [{ separator: true as const }] : []),
          ...saved.map((name) => ({ command: `layout.saved.${name}` })),
          { separator: true },
          { command: "layout.save" },
          { command: "layout.forget" },
          { command: "layout.reset" },
        ],
      },
      { separator: true },
      { command: "view.sidebar" },
      { command: "window.tile" },
      { command: "window.cascade" },
      { separator: true },
      { command: "workbench.commandPalette" },
    ],
  },
  {
    label: "Panels",
    items: [
      { command: "panel.inspector" },
      { command: "panel.console" },
      { separator: true },
      { command: "tab.close" },
      { command: "tab.maximize" },
      { command: "tab.float" },
      { command: "tab.dock" },
    ],
  },
];

const windows = createWindowStore();

function Editor({ layout, setLayout }: { layout: Layout; setLayout: (layout: Layout) => void }) {
  const [saved, setSaved] = useState(loadSaved);
  const [naming, setNaming] = useState(false);
  useEffect(() => writeStorage(savedKey, JSON.stringify(saved)), [saved]);
  const menus = useMemo(() => menusFor(Object.keys(saved)), [saved]);
  const paletteKeys = useKeybindingLabel("Mod+Shift+P");

  const show = (panel: string) =>
    setLayout(revealPanel(addPanel(layout, panel, groupOf(layout, "scene")?.id), panel));
  // The sidebar the scene tree is in: Mod+B folds it, as its rail's shown panel does.
  const sidebar = () => {
    const group = groupOf(layout, "explorer");
    return group && sidebarOf(layout, group.id);
  };
  const toggleSidebar = () => {
    const node = sidebar();
    if (node) setLayout(toggleCollapsedNode(layout, node));
  };
  // The floating windows laid out over the dock: tiled, or cascaded.
  const arrange = (rects: (count: number, area: Rect) => Rect[]) => {
    const box = document.querySelector("[data-dock-area=main]")?.getBoundingClientRect();
    if (!box) return;
    const placed = rects(layout.floating.length, {
      x: 0,
      y: 0,
      width: box.width,
      height: box.height,
    });
    setLayout({
      ...layout,
      floating: layout.floating.map((floating, i) => ({ ...floating, ...placed[i]! })),
    });
  };
  const commands = useMemo<Command[]>(
    () => [
      {
        id: "file.new",
        title: "New scene",
        description: "An empty world: terrain, a camera and a sun.",
        category: "File",
        keybinding: "Mod+Alt+N",
        run: () => void toasts.add({ title: "New scene" }, { timeout: 2500 }),
      },
      {
        id: "file.save",
        title: "Save",
        description: "Writes forest.scene; the layout is kept on its own.",
        category: "File",
        keybinding: "Mod+S",
        run: () =>
          void toasts.add({ title: "Saved", description: "forest.scene" }, { timeout: 2500 }),
      },
      {
        id: "window.about",
        title: "About membrillo…",
        category: "Help",
        run: () =>
          openWindowIn(windows, {
            id: "about",
            title: "About membrillo",
            x: 120,
            y: 80,
            width: 340,
            height: 180,
          }),
      },
      {
        id: "layout.code",
        title: "Code editor layout",
        category: "Layout",
        keybinding: "Mod+Alt+1",
        run: () => setLayout(codeLayout()),
      },
      {
        id: "layout.scene",
        title: "Scene editor layout",
        category: "Layout",
        keybinding: "Mod+Alt+2",
        run: () => setLayout(sceneLayout()),
      },
      {
        id: "layout.four",
        title: "Four groups layout",
        category: "Layout",
        keybinding: "Mod+Alt+3",
        run: () => setLayout(fourLayout()),
      },
      {
        id: "layout.reset",
        title: "Reset layout",
        category: "Layout",
        run: () => setLayout(codeLayout()),
      },
      {
        id: "panel.inspector",
        title: "Show inspector",
        category: "Panels",
        keybinding: "Mod+I",
        run: () => show("inspector"),
      },
      {
        id: "panel.console",
        title: "Show console",
        category: "Panels",
        keybinding: "Mod+J",
        run: () => show("console"),
      },
      // Tabs: each acts on the active tab of the group last in focus.
      ...tabCommands.map(([id, title, keybinding, act]) => ({
        id: `tab.${id}`,
        title,
        category: "Tab",
        keybinding,
        enabled: () => focusedPanel(layout) !== undefined,
        run: () => {
          const panel = focusedPanel(layout);
          if (panel) setLayout(act(layout, panel));
        },
      })),
      {
        id: "view.sidebar",
        title: "Toggle sidebar",
        category: "View",
        keybinding: "Mod+B",
        run: () => toggleSidebar(),
      },
      {
        id: "window.tile",
        title: "Tile windows",
        category: "Window",
        enabled: () => layout.floating.length > 0,
        run: () => arrange(tileRects),
      },
      {
        id: "window.cascade",
        title: "Cascade windows",
        category: "Window",
        enabled: () => layout.floating.length > 0,
        run: () => arrange(cascadeRects),
      },
      {
        id: "layout.save",
        title: "Save layout as…",
        category: "Layout",
        run: () => setNaming(true),
      },
      {
        id: "layout.forget",
        title: "Forget saved layouts",
        category: "Layout",
        enabled: () => Object.keys(saved).length > 0,
        run: () => setSaved({}),
      },
      ...Object.entries(saved).map(([name, text]) => ({
        id: `layout.saved.${name}`,
        title: name,
        category: "Layout",
        run: () => setLayout(parseLayout(text, panelIds) ?? layout),
      })),
    ],
    // Rebuilt with the layout they act on.
    [layout, saved],
  );
  useCommandList(commands);

  return (
    <Workbench
      menuBar={
        <MenuBar
          menus={menus}
          // The tools in the bar's middle: no toolbar row of their own.
          center={
            <ToggleGroup selectionMode="single" defaultSelectedKeys={["move"]} aria-label="Tool">
              <Toggle id="move">Move</Toggle>
              <Toggle id="rotate">Rotate</Toggle>
              <Toggle id="scale">Scale</Toggle>
            </ToggleGroup>
          }
        />
      }
      statusBar={
        <StatusBar end={<span>{paletteKeys} commands</span>}>
          <span>⎇ main</span>
          <span>forest.scene</span>
        </StatusBar>
      }
    >
      <Dock layout={layout} onLayoutChange={setLayout} sidebars={sidebars} foldable>
        <DemoPanels />
      </Dock>
      <WindowLayer
        store={windows}
        render={() => (
          <div className={css.pad}>
            <strong>membrillo</strong>
            <span>Design system, components and workbench, on vanilla-extract and React Aria.</span>
          </div>
        )}
      />
      <Modal isOpen={naming} onOpenChange={setNaming}>
        <DialogBody
          title="Save layout"
          actions={
            <>
              <Button slot="close">Cancel</Button>
              <Button intent="primary" type="submit" form="save-layout">
                Save
              </Button>
            </>
          }
        >
          <form
            id="save-layout"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get("name");
              const name = typeof value === "string" ? value.trim() : "";
              if (!name) return;
              setSaved({ ...saved, [name]: serializeLayout(layout) });
              setNaming(false);
              toasts.add({ title: "Layout saved", description: name }, { timeout: 2500 });
            }}
          >
            <TextField name="name" label="Name" autoFocus isRequired />
          </form>
        </DialogBody>
      </Modal>
      <CommandPalette />
    </Workbench>
  );
}

/** The editor, its commands and its layout, kept between visits. */
export function WorkbenchDemo() {
  const registry = useMemo(() => createRegistry({ platform: detectPlatform() }), []);
  const [layout, setLayout] = useState(loadLayout);
  useEffect(() => writeStorage(storageKey, serializeLayout(layout)), [layout]);
  return (
    <CommandsProvider registry={registry}>
      <Editor layout={layout} setLayout={setLayout} />
    </CommandsProvider>
  );
}
