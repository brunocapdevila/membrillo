import {
  Button,
  ColorPicker,
  HierarchyIcon,
  InspectorIcon,
  Menu,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  NumberField,
  Pane,
  Popover,
  Select,
  Option,
  Separator,
  Slider,
  SplitView,
  Switch,
  Foldout,
  Toggle,
  ToggleGroup,
  Toolbar,
  Tree,
  TreeItem,
  VectorField,
} from "@membrillo/ui";
import { useState, type ReactNode } from "react";
import * as css from "../app.css.ts";

const repository = "https://github.com/brunocapdevila/membrillo";

function AppMenu({ title, children }: { title: string; children: ReactNode }) {
  return (
    <MenuTrigger>
      <Button intent="ghost" size="sm">
        {title}
      </Button>
      <Popover placement="bottom start">
        <Menu>{children}</Menu>
      </Popover>
    </MenuTrigger>
  );
}

/** A small scene editor, made of membrillo's components only: what the library is for. */
function EditorDemo() {
  const [position, setPosition] = useState([2.5, 0, -1]);
  return (
    <div className={css.editorDemo}>
      <div className={css.menuBar}>
        <AppMenu title="File">
          <MenuItem shortcut="⌘N">New scene</MenuItem>
          <MenuItem shortcut="⌘O">Open…</MenuItem>
          <MenuSeparator />
          <MenuItem shortcut="⌘S">Save</MenuItem>
        </AppMenu>
        <AppMenu title="Edit">
          <MenuItem shortcut="⌘Z">Undo</MenuItem>
          <MenuItem shortcut="⇧⌘Z">Redo</MenuItem>
          <MenuSeparator />
          <MenuItem shortcut="⌘D">Duplicate</MenuItem>
        </AppMenu>
        <AppMenu title="View">
          <MenuItem>Frame selection</MenuItem>
          <MenuItem>Show grid</MenuItem>
        </AppMenu>
      </div>
      <SplitView>
        <Pane label="Scene" defaultSize={200} minSize={140} collapsible collapsedSize={0}>
          <div className={css.paneHead}>
            <HierarchyIcon /> Scene
          </div>
          <div className={css.paneBody}>
            <Tree
              aria-label="Scene"
              defaultExpandedKeys={["world", "island"]}
              defaultSelectedKeys={["boat"]}
              selectionMode="single"
            >
              <TreeItem id="world" title="World">
                <TreeItem id="island" title="Island">
                  <TreeItem id="terrain" title="Terrain" />
                  <TreeItem id="boat" title="Boat" />
                  <TreeItem id="trees" title="Trees" />
                </TreeItem>
                <TreeItem id="sun" title="Sun" />
                <TreeItem id="camera" title="Camera" />
              </TreeItem>
            </Tree>
          </div>
        </Pane>
        <Pane label="Viewport" minSize={200}>
          <div className={css.viewport}>
            <div className={css.viewportTools}>
              <Toolbar aria-label="Tools">
                <ToggleGroup
                  selectionMode="single"
                  defaultSelectedKeys={["move"]}
                  aria-label="Tool"
                >
                  <Toggle id="move">Move</Toggle>
                  <Toggle id="rotate">Rotate</Toggle>
                  <Toggle id="scale">Scale</Toggle>
                </ToggleGroup>
                <Separator orientation="vertical" />
                <Toggle aria-label="Snap" defaultSelected>
                  Snap
                </Toggle>
              </Toolbar>
            </div>
            <div className={css.canvas}>
              <div className={css.selected} />
            </div>
          </div>
        </Pane>
        <Pane label="Inspector" defaultSize={300} minSize={240}>
          <div className={css.paneHead}>
            <InspectorIcon /> Boat
          </div>
          <div className={css.paneBody}>
            <Foldout title="Transform" defaultExpanded>
              <VectorField
                layout="inline"
                label="Position"
                value={position}
                onChange={setPosition}
                step={0.1}
              />
              <NumberField
                layout="inline"
                label="Rotation"
                defaultValue={30}
                minValue={0}
                maxValue={360}
              />
              <NumberField layout="inline" label="Scale" defaultValue={1} step={0.1} />
            </Foldout>
            <Foldout title="Material" defaultExpanded>
              <Select layout="inline" label="Kind" defaultSelectedKey="wood">
                <Option id="wood">Wood</Option>
                <Option id="metal">Metal</Option>
                <Option id="glass">Glass</Option>
              </Select>
              <ColorPicker label="Tint" defaultValue="#b07a4a" />
              <Slider label="Roughness" defaultValue={0.7} minValue={0} maxValue={1} step={0.01} />
            </Foldout>
            <Foldout title="Physics">
              <Switch defaultSelected>Floats</Switch>
              <NumberField layout="inline" label="Mass" defaultValue={240} />
              <NumberField layout="inline" label="Fog" defaultValue={0.055} nudge={0.01} steppers />
            </Foldout>
          </div>
        </Pane>
      </SplitView>
    </div>
  );
}

const featureList = [
  [
    "Made for tools",
    "Number fields you drag to scrub, knobs, vector fields, trees, resizable tables and split views, menus with shortcuts.",
  ],
  [
    "Accessible",
    "React Aria's keyboard, focus and screen reader behaviour, AA contrast on every surface, 24px touch targets.",
  ],
  [
    "Zero runtime",
    "vanilla-extract recipes compiled to CSS files and variables: a page ships the styles it uses, nothing more.",
  ],
  [
    "Your own look",
    "A theme from a few OKLCH seeds, light and dark in one. Start from 23 presets, or tune one live in Customize.",
  ],
  [
    "A workbench",
    "An editor's shell: dockable panels and floating windows, a command palette and shortcuts, an explorer, a viewport.",
  ],
  [
    "AI native",
    "One documented way per thing, typed props, plain names, and an AGENTS.md that tells a coding agent the rules.",
  ],
] as const;

export function OverviewPage({ onCustomize }: { onCustomize: () => void }) {
  return (
    <>
      <header className={css.hero}>
        <h1 className={css.heroTitle}>
          The UI kit for <span className={css.accent}>tools and editors</span>.
        </h1>
        <p className={css.lead}>
          membrillo is a React UI library for the dense, keyboard-driven interfaces creative tools
          are made of. Its components are React Aria's, its look a vanilla-extract design system you
          can make your own.
        </p>
        <pre className={css.install}>npm install @membrillo/design @membrillo/ui</pre>
        <div className={css.actions}>
          <Button intent="primary" onPress={() => (location.hash = "/buttons")}>
            Browse components
          </Button>
          <Button onPress={() => (location.hash = "/editor")}>See the workbench</Button>
          <Button onPress={onCustomize}>Customize the theme</Button>
          <Button intent="ghost" onPress={() => window.open(repository, "_blank", "noopener")}>
            GitHub
          </Button>
        </div>
      </header>
      <section className={css.example} aria-label="An editor">
        <div className={css.exampleHead}>
          <h2 className={css.exampleTitle}>An editor, from membrillo alone</h2>
          <p className={css.note}>
            Menus, a resizable split view, a tree, a toolbar and an inspector. Try the keyboard,
            drag the dividers, scrub a number by its label. With docking panels and a command
            palette, it is the workbench.
          </p>
        </div>
        <EditorDemo />
      </section>
      <section className={css.features} aria-label="Features">
        {featureList.map(([title, text]) => (
          <div key={title} className={css.feature}>
            <h3 className={css.featureTitle}>{title}</h3>
            <p className={css.note}>{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
