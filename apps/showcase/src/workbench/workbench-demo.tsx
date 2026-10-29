import { colorMode } from "membrillo-design/theme";
import type { PresetName } from "membrillo-design/presets";
import { presetThemes } from "membrillo-design/presets/themes";
import {
  Button,
  DialogBody,
  DialogTrigger,
  Modal,
  Popover,
  PortalProvider,
  TextField,
  Toasts,
  Toggle,
  ToggleGroup,
  toasts,
} from "membrillo-ui";
import {
  ActivityBar,
  CommandPalette,
  CommandsProvider,
  DockView,
  MenuBar,
  StatusBar,
  WindowLayer,
  Workbench,
  addPanel,
  cascadeRects,
  createCommandRegistry,
  createWindowStore,
  detectPlatform,
  dockPanel,
  floatPanel,
  focusedPanel,
  groupOf,
  openWindowIn,
  parseLayout,
  removePanel,
  revealPanel,
  serializeLayout,
  sidebarOf,
  split,
  tabs,
  tileRects,
  toggleCollapsedNode,
  toggleMaximizedGroup,
  useCommandRegistry,
  useKeybindingLabel,
  type Command,
  type Layout,
  type MenuSpec,
  type PanelSpec,
  type Rect,
} from "membrillo-workbench";
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { NodeGraph } from "./node-graph-demo.tsx";
import { AssetsPanel } from "./workbench-assets.tsx";
import { SceneInspector, SceneTree, SceneViewport } from "./workbench-scene.tsx";
import * as css from "./workbench-demo.css.ts";

/**
 * A whole editor built from membrillo: switch between a code editor's layout
 * and a scene editor's, between themes and modes. Drag tabs to rearrange,
 * drop one on nothing to float it. ⇧⌘P lists every command.
 */

type Mode = keyof typeof colorMode;
type Theme = PresetName | "stock";

// A code editor: files in a fixed sidebar, editors centre, console in a fixed bottom panel.
const codeLayout = (): Layout => ({
  root: split(
    "s1",
    "row",
    [
      { ...tabs("side", ["explorer", "search"]), basis: 260 },
      split(
        "s2",
        "column",
        [
          tabs("editors", ["scene", "graph", "assets"]),
          { ...tabs("bottom", ["console", "problems"]), basis: 200 },
        ],
        [0.72, 0.28],
      ),
    ],
    [0.22, 0.78],
  ),
  floating: [],
});

// A scene editor: scene tree left, viewport centre, inspector right, assets below.
const sceneLayout = (): Layout => ({
  root: split(
    "s1",
    "row",
    [
      {
        ...split(
          "s2",
          "column",
          [tabs("tree", ["explorer"]), tabs("files", ["search"])],
          [0.6, 0.4],
        ),
        basis: 240,
      },
      split(
        "s3",
        "column",
        [tabs("view", ["scene", "graph"]), tabs("bottom", ["console", "problems"])],
        [0.75, 0.25],
      ),
      { ...tabs("right", ["inspector"]), basis: 300 },
    ],
    [0.2, 0.55, 0.25],
  ),
  floating: [],
});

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

const storageKey = "membrillo.workbench.layout";

/** Layouts saved by name, as `serializeLayout` text. */
const savedKey = "membrillo.workbench.saved-layouts";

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
  return (saved && parseLayout(saved, Object.keys(panels))) || codeLayout();
}

function loadSaved(): Record<string, string> {
  try {
    return JSON.parse(readStorage(savedKey) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

const panels: Record<string, PanelSpec> = {
  explorer: {
    title: "Scene",
    render: () => (
      <div className={css.pad}>
        <SceneTree />
      </div>
    ),
  },
  search: {
    title: "Search",
    render: () => (
      <div className={css.pad}>
        <TextField aria-label="Search" placeholder="Search assets…" />
      </div>
    ),
  },
  scene: { title: "Viewport", render: () => <SceneViewport /> },
  graph: {
    title: "Shader graph",
    render: () => (
      <div className={css.fill}>
        <NodeGraph height="100%" />
      </div>
    ),
  },
  inspector: { title: "Inspector", render: () => <SceneInspector /> },
  assets: { title: "Assets", render: () => <AssetsPanel /> },
  console: {
    title: "Console",
    // Its own button, in the tab strip while it is the active tab.
    actions: (
      <DialogTrigger>
        <Button size="xs" intent="ghost" iconOnly aria-label="About the console">
          ?
        </Button>
        <Popover placement="bottom end">
          <DialogBody title="Console" className={css.help}>
            What the world and the shader graph said, newest last. Its "?" sits in the tab strip: a
            panel's actions, shown while its tab is the active one.
          </DialogBody>
        </Popover>
      </DialogTrigger>
    ),
    render: () => (
      <pre className={css.log}>
        {"[12:00:01] world loaded: 64×64×16, 3 materials\n"}
        <span className={css.warn}>{"[12:00:02] water: 12 cells over capacity, clamped\n"}</span>
        {"[12:00:02] steps at 60 Hz, 0.8 ms each\n"}
        <span className={css.error}>
          {"[12:00:05] shader graph: 'Mix.t' expects float, got color\n"}
        </span>
      </pre>
    ),
  },
  problems: { title: "Problems", render: () => <pre className={css.log}>1 error, 1 warning</pre> },
};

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
          ...(saved.length ? [{ separator: true as const }] : []),
          ...saved.map((name) => ({ command: `layout.saved.${name}` })),
          { separator: true },
          { command: "layout.save" },
          { command: "layout.forget" },
          { command: "layout.reset" },
        ],
      },
      { separator: true },
      {
        label: "Theme",
        items: [
          { command: "theme.stock" },
          { command: "theme.workbench" },
          { command: "theme.pro" },
          { command: "theme.glyph" },
          { command: "theme.quince" },
        ],
      },
      {
        label: "Mode",
        items: [{ command: "mode.system" }, { command: "mode.light" }, { command: "mode.dark" }],
      },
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
      { command: "panel.graph" },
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

/** Registers a list of commands while mounted, replacing them when the list changes. */
function useCommands(list: Command[]) {
  const registry = useCommandRegistry();
  useEffect(() => {
    const removers = list.map((command) => registry.register(command));
    return () => removers.forEach((remove) => remove());
  }, [registry, list]);
}

/** Where the editor's theme and mode go, and what it starts with. */
interface Scope {
  /** The element the theme and mode classes go on. */
  root: HTMLElement;
  /** Unset, the editor follows the page's theme or mode until one is picked. */
  theme?: Theme;
  mode?: Mode;
}

function Editor({
  layout,
  setLayout,
  scope,
}: {
  layout: Layout;
  setLayout: (layout: Layout) => void;
  scope: Scope;
}) {
  const [theme, setTheme] = useState<Theme | undefined>(scope.theme);
  const [mode, setMode] = useState<Mode | undefined>(scope.mode);
  const [activity, setActivity] = useState("explorer");
  const [saved, setSaved] = useState(loadSaved);
  const [naming, setNaming] = useState(false);
  useEffect(() => writeStorage(savedKey, JSON.stringify(saved)), [saved]);
  const menus = useMemo(() => menusFor(Object.keys(saved)), [saved]);
  const paletteKeys = useKeybindingLabel("Mod+Shift+P");

  useEffect(() => {
    const classes = [
      theme && theme !== "stock" ? presetThemes[theme] : "",
      mode ? colorMode[mode] : "",
    ].filter(Boolean);
    scope.root.classList.add(...classes);
    return () => scope.root.classList.remove(...classes);
  }, [scope.root, theme, mode]);

  const show = (panel: string) =>
    setLayout(revealPanel(addPanel(layout, panel, groupOf(layout, "scene")?.id), panel));
  // The sidebar the scene tree is in: the activity bar and Mod+B fold it.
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
        run: () => toasts.add({ title: "New scene" }, { timeout: 2500 }),
      },
      {
        id: "file.save",
        title: "Save",
        description: "Writes forest.scene; the layout is kept on its own.",
        category: "File",
        keybinding: "Mod+S",
        run: () => toasts.add({ title: "Saved", description: "forest.scene" }, { timeout: 2500 }),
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
        id: "layout.reset",
        title: "Reset layout",
        category: "Layout",
        run: () => setLayout(codeLayout()),
      },
      ...(["stock", "workbench", "pro", "glyph", "quince"] as const).map((name) => ({
        id: `theme.${name}`,
        title: `${name[0]!.toUpperCase()}${name.slice(1)}`,
        category: "Theme",
        run: () => setTheme(name),
      })),
      ...(["system", "light", "dark"] as const).map((name) => ({
        id: `mode.${name}`,
        title: `${name[0]!.toUpperCase()}${name.slice(1)}`,
        category: "Mode",
        run: () => setMode(name),
      })),
      {
        id: "panel.inspector",
        title: "Show inspector",
        category: "Panels",
        keybinding: "Mod+I",
        run: () => show("inspector"),
      },
      {
        id: "panel.graph",
        title: "Show shader graph",
        category: "Panels",
        run: () => show("graph"),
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
        run: () => setLayout(parseLayout(text, Object.keys(panels)) ?? layout),
      })),
    ],
    // Rebuilt with the layout they act on.
    [layout, saved],
  );
  useCommands(commands);

  return (
    <Workbench
      menuBar={<MenuBar menus={menus} />}
      toolbar={
        <ToggleGroup selectionMode="single" defaultSelectedKeys={["move"]} aria-label="Tool">
          <Toggle id="move">Move</Toggle>
          <Toggle id="rotate">Rotate</Toggle>
          <Toggle id="scale">Scale</Toggle>
        </ToggleGroup>
      }
      activityBar={
        <ActivityBar
          activities={[
            { id: "explorer", label: "Scene", icon: "☰" },
            { id: "search", label: "Search", icon: "⌕" },
            { id: "graph", label: "Shader graph", icon: "⧉" },
            { id: "inspector", label: "Inspector", icon: "⚙" },
          ]}
          selected={activity}
          onSelect={(id) => {
            // The open activity again folds its sidebar, as in VS Code.
            if (id === activity && groupOf(layout, id)?.active === id) return toggleSidebar();
            setActivity(id);
            setLayout(revealPanel(addPanel(layout, id, groupOf(layout, "explorer")?.id), id));
          }}
        />
      }
      statusBar={
        <StatusBar end={<span>{paletteKeys} commands</span>}>
          <span>⎇ main</span>
          <span>
            {theme} · {mode}
          </span>
        </StatusBar>
      }
    >
      <DockView layout={layout} onLayoutChange={setLayout} panels={panels} />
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
      <Toasts />
    </Workbench>
  );
}

function App({ scope }: { scope: Scope }) {
  const registry = useMemo(() => createCommandRegistry(detectPlatform()), []);
  const [layout, setLayout] = useState(loadLayout);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, serializeLayout(layout));
    } catch {
      // Storage may be unavailable: the layout just is not kept.
    }
  }, [layout]);
  return (
    <CommandsProvider registry={registry}>
      {/* Menus and popovers open inside the scope, so they take its theme and mode. */}
      <PortalProvider
        getContainer={() => (scope.root === document.documentElement ? document.body : scope.root)}
      >
        <Editor layout={layout} setLayout={setLayout} scope={scope} />
      </PortalProvider>
    </CommandsProvider>
  );
}

/**
 * Mounts the editor into `container`, theming `scope.root`; returns what
 * unmounts it. On its own page the root is the document's; in the showcase,
 * the frame around it.
 */
export function mountWorkbench(container: HTMLElement, scope: Scope): () => void {
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <App scope={scope} />
    </StrictMode>,
  );
  return () => root.unmount();
}
