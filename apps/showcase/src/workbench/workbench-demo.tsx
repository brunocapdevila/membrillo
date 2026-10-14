import { colorMode } from "membrillo-design/theme";
import { presetThemes, type PresetName } from "membrillo-design/presets";
import {
  Foldout,
  NumberField,
  Option,
  Select,
  Switch,
  TextField,
  Toasts,
  Toggle,
  ToggleGroup,
  Tree,
  TreeItem,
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
  createCommandRegistry,
  createWindowStore,
  detectPlatform,
  groupOf,
  openWindowIn,
  split,
  tabs,
  useCommandRegistry,
  useKeybindingLabel,
  type Command,
  type Layout,
  type MenuSpec,
  type PanelSpec,
} from "membrillo-workbench";
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { NodeGraph } from "./node-graph-demo.tsx";
import * as css from "./workbench-demo.css.ts";

/**
 * A whole editor built from membrillo: switch between a code editor's layout
 * and a scene editor's, between themes and modes. Drag tabs to rearrange,
 * drop one on nothing to float it. ⇧⌘P lists every command.
 */

type Mode = keyof typeof colorMode;
type Theme = PresetName | "stock";

// A code editor: files left, editors centre, console below.
const codeLayout = (): Layout => ({
  root: split(
    "s1",
    "row",
    [
      tabs("side", ["explorer", "search"]),
      split(
        "s2",
        "column",
        [tabs("editors", ["scene", "graph"]), tabs("bottom", ["console", "problems"])],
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
      split("s2", "column", [tabs("tree", ["explorer"]), tabs("files", ["search"])], [0.6, 0.4]),
      split(
        "s3",
        "column",
        [tabs("view", ["scene", "graph"]), tabs("bottom", ["console", "problems"])],
        [0.75, 0.25],
      ),
      tabs("right", ["inspector"]),
    ],
    [0.2, 0.55, 0.25],
  ),
  floating: [],
});

const storageKey = "membrillo.workbench.layout";

function loadLayout(): Layout {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return JSON.parse(saved) as Layout;
  } catch {
    // No storage, or nothing usable in it: start fresh.
  }
  return codeLayout();
}

function SceneTree() {
  return (
    <Tree
      aria-label="Scene"
      defaultExpandedKeys={["world", "terrain"]}
      selectionMode="single"
      defaultSelectedKeys={["river"]}
    >
      <TreeItem id="world" title="World">
        <TreeItem id="terrain" title="Terrain">
          <TreeItem id="grass" title="Grass" />
          <TreeItem id="river" title="River" />
          <TreeItem id="rocks" title="Rocks" />
        </TreeItem>
        <TreeItem id="camera" title="Camera" />
        <TreeItem id="lights" title="Lights">
          <TreeItem id="sun" title="Sun" />
        </TreeItem>
      </TreeItem>
    </Tree>
  );
}

function Inspector() {
  return (
    <div className={css.pad}>
      <Foldout title="River" defaultExpanded>
        <TextField layout="inline" label="Name" defaultValue="River" />
        <Switch defaultSelected>Visible</Switch>
      </Foldout>
      <Foldout title="Transform" defaultExpanded>
        <NumberField layout="inline" label="X" defaultValue={12} step={0.5} />
        <NumberField layout="inline" label="Y" defaultValue={-3} step={0.5} />
        <NumberField
          layout="inline"
          label="Rotation"
          defaultValue={45}
          minValue={0}
          maxValue={360}
        />
      </Foldout>
      <Foldout title="Water" defaultExpanded>
        <Select layout="inline" label="Flow" defaultSelectedKey="liquid">
          <Option id="liquid">Liquid</Option>
          <Option id="granular">Granular</Option>
        </Select>
        <NumberField
          layout="inline"
          label="Viscosity"
          defaultValue={0.2}
          step={0.01}
          minValue={0}
        />
      </Foldout>
    </div>
  );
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
  scene: {
    title: "Viewport",
    render: () => (
      <>
        <div className={css.viewport} />
        <span className={css.viewportLabel}>Perspective · drag the tabs above to rearrange</span>
      </>
    ),
  },
  graph: {
    title: "Shader graph",
    render: () => (
      <div className={css.fill}>
        <NodeGraph height="100%" />
      </div>
    ),
  },
  inspector: { title: "Inspector", render: () => <Inspector /> },
  console: {
    title: "Console",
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

const menus: MenuSpec[] = [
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
      { command: "layout.code" },
      { command: "layout.scene" },
      { command: "layout.reset" },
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

function Editor({ layout, setLayout }: { layout: Layout; setLayout: (layout: Layout) => void }) {
  const [theme, setTheme] = useState<Theme>("workbench");
  const [mode, setMode] = useState<Mode>("dark");
  const [activity, setActivity] = useState("explorer");
  const paletteKeys = useKeybindingLabel("Mod+Shift+P");

  useEffect(() => {
    document.documentElement.className = [
      theme === "stock" ? "" : presetThemes[theme],
      colorMode[mode],
    ].join(" ");
  }, [theme, mode]);

  const show = (panel: string) => setLayout(addPanel(layout, panel, groupOf(layout, "scene")?.id));
  const commands = useMemo<Command[]>(
    () => [
      {
        id: "file.new",
        title: "New scene",
        category: "File",
        keybinding: "Mod+Alt+N",
        run: () => toasts.add({ title: "New scene" }, { timeout: 2500 }),
      },
      {
        id: "file.save",
        title: "Save",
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
    ],
    // Rebuilt with the layout they act on.
    [layout],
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
            setActivity(id);
            setLayout(addPanel(layout, id, groupOf(layout, "explorer")?.id));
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
      <CommandPalette />
      <Toasts />
    </Workbench>
  );
}

function App() {
  const registry = useMemo(() => createCommandRegistry(detectPlatform()), []);
  const [layout, setLayout] = useState(loadLayout);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout));
    } catch {
      // Storage may be unavailable: the layout just is not kept.
    }
  }, [layout]);
  return (
    <CommandsProvider registry={registry}>
      <Editor layout={layout} setLayout={setLayout} />
    </CommandsProvider>
  );
}

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
