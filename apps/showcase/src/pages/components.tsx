import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Dialog,
  DialogBody,
  DialogTrigger,
  Foldout,
  HelpIcon,
  IconRail,
  IconRailItem,
  IconRailSeparator,
  IconRailSpacer,
  FoldoutGroup,
  Kbd,
  LibraryIcon,
  Link,
  Menu,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
  Modal,
  NavigationTree,
  NavigationTreeItem,
  NumberField,
  Option,
  Pane,
  Panel,
  Popover,
  ProfilerIcon,
  RouterProvider,
  SearchIcon,
  Select,
  Separator,
  SplitView,
  Submenu,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TextField,
  Toggle,
  ToggleGroup,
  Toolbar,
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeItem,
  VectorField,
  toasts,
} from "@membrillo/ui";
import { useState } from "react";
import * as css from "../app.css.ts";
import { Example, Page } from "../page.tsx";

/** Actions, menus, overlays, navigation and layout. */

const intents = ["primary", "secondary", "ghost", "danger"] as const;
const sizes = ["xs", "sm", "md", "lg"] as const;

export function ButtonsPage() {
  const [pinned, setPinned] = useState(false);
  return (
    <Page
      title="Buttons"
      lead="Four intents and four sizes. A button is React Aria's: it presses on pointer, Enter and Space alike."
    >
      <Example
        title="Intents"
        note="Primary for the one main action, secondary for the rest, ghost in toolbars, danger for what cannot be undone."
      >
        {intents.map((intent) => (
          <Button key={intent} intent={intent}>
            {intent[0]!.toUpperCase() + intent.slice(1)}
          </Button>
        ))}
      </Example>
      <Example title="Sizes" note="Each follows density: switch it in the header.">
        {sizes.map((size) => (
          <Button key={size} intent="primary" size={size}>
            Size {size}
          </Button>
        ))}
      </Example>
      <Example
        title="A colour of your own"
        note="buttonFill gives a solid button its fill and its text: hovered and pressed follow from them."
      >
        <Button intent="primary" className={css.inkButton}>
          Sign in
        </Button>
      </Example>
      <Example
        title="Icon only, disabled, pressed"
        note="An icon-only button needs an aria-label; a ghost button with aria-pressed is a toggle."
      >
        <Button iconOnly aria-label="Add">
          +
        </Button>
        <Button isDisabled>Disabled</Button>
        <Button intent="ghost" aria-pressed={pinned} onPress={() => setPinned(!pinned)}>
          {pinned ? "Pinned" : "Pin"}
        </Button>
      </Example>
    </Page>
  );
}

export function MenusPage() {
  const [last, setLast] = useState("nothing yet");
  const [grid, setGrid] = useState(new Set(["snap"]));
  return (
    <Page
      title="Menus"
      lead="Menus with shortcuts, submenus, sections and checked items: everything a menu bar needs, all of it keyboard-driven."
    >
      <Example title="A menu bar" note={`Open File and follow Open recent. Last action: ${last}.`}>
        <MenuTrigger>
          <Button intent="ghost">File</Button>
          <Popover placement="bottom start">
            <Menu onAction={(key) => setLast(String(key))}>
              <MenuItem id="new" shortcut="⌘N">
                New scene
              </MenuItem>
              <MenuItem id="open" shortcut="⌘O">
                Open…
              </MenuItem>
              <Submenu trigger={<MenuItem id="recent">Open recent</MenuItem>}>
                <MenuItem id="forest">forest.scene</MenuItem>
                <MenuItem id="river">river.scene</MenuItem>
              </Submenu>
              <MenuSeparator />
              <MenuItem id="save" shortcut="⌘S">
                Save
              </MenuItem>
              <MenuItem id="saveAs" shortcut="⇧⌘S" isDisabled>
                Save as…
              </MenuItem>
              <MenuSeparator />
              <Submenu trigger={<MenuItem id="export">Export</MenuItem>}>
                <MenuItem id="png">PNG</MenuItem>
                <MenuItem id="svg">SVG</MenuItem>
                <MenuItem id="glb">glTF binary</MenuItem>
              </Submenu>
            </Menu>
          </Popover>
        </MenuTrigger>
        <MenuTrigger>
          <Button intent="ghost">View</Button>
          <Popover placement="bottom start">
            <Menu
              selectionMode="multiple"
              selectedKeys={grid}
              onSelectionChange={(keys) =>
                setGrid(new Set(keys === "all" ? ["show", "snap"] : Array.from(keys, String)))
              }
            >
              <MenuSection title="Grid">
                <MenuItem id="show">Show grid</MenuItem>
                <MenuItem id="snap">Snap to grid</MenuItem>
              </MenuSection>
            </Menu>
          </Popover>
        </MenuTrigger>
      </Example>
      <Example
        title="Descriptions"
        note="A second, muted line under an item, read out as its description."
      >
        <MenuTrigger>
          <Button>Add object</Button>
          <Popover placement="bottom start">
            <Menu onAction={(key) => setLast(String(key))}>
              <MenuItem id="light" description="Lights the scene from one point.">
                Point light
              </MenuItem>
              <MenuItem id="camera" description="A view to render from.">
                Camera
              </MenuItem>
              <MenuItem id="emitter" description="Spawns particles over time.">
                Emitter
              </MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
      </Example>
    </Page>
  );
}

export function OverlaysPage() {
  return (
    <Page
      title="Overlays"
      lead="Tooltips, popovers, dialogs and toasts. Focus moves in and comes back, Escape closes, and the page behind stays inert."
    >
      <Example
        title="Tooltip and popover"
        note="A tooltip waits before it shows; a popover closes on Escape or a click outside."
      >
        <TooltipTrigger delay={300}>
          <Button>Hover me</Button>
          <Tooltip>Tooltips wait, then show; they hide on Escape.</Tooltip>
        </TooltipTrigger>
        <DialogTrigger>
          <Button>Popover</Button>
          <Popover placement="bottom start">
            <Dialog aria-label="About" style={{ padding: 8, maxWidth: "16rem" }}>
              A plain popover: focus returns to its button when it closes.
            </Dialog>
          </Popover>
        </DialogTrigger>
      </Example>
      <Example title="Dialog and toast" note="Confirm, and a toast says it is done.">
        <DialogTrigger>
          <Button intent="danger">Delete scene…</Button>
          <Modal>
            <DialogBody
              title="Delete “forest.scene”?"
              actions={
                <>
                  <Button slot="close">Cancel</Button>
                  <Button
                    intent="danger"
                    slot="close"
                    onPress={() =>
                      toasts.add(
                        { title: "Scene deleted", description: "forest.scene" },
                        { timeout: 4000 },
                      )
                    }
                  >
                    Delete
                  </Button>
                </>
              }
            >
              <p className={css.muted} style={{ margin: 0 }}>
                Its layers and history go with it. This cannot be undone.
              </p>
            </DialogBody>
          </Modal>
        </DialogTrigger>
        <Button
          onPress={() =>
            toasts.add(
              { title: "Saved", description: "All changes are on disk." },
              { timeout: 3000 },
            )
          }
        >
          Show a toast
        </Button>
      </Example>
      <Example title="Keys" note="Shortcuts written as keys.">
        <span className={css.muted}>
          Command palette: <Kbd>⌘</Kbd> <Kbd>⇧</Kbd> <Kbd>P</Kbd>
        </span>
      </Example>
    </Page>
  );
}

export function NavigationPage() {
  const [route, setRoute] = useState("/guides/themes");
  const [railOn, setRailOn] = useState("library");
  return (
    <Page
      title="Navigation"
      lead="Tabs, toolbars, trees and breadcrumbs: how a tool moves between documents, modes and places."
    >
      <Example
        title="Tabs"
        note="Line tabs for settings, box tabs for open documents."
        layout="column"
      >
        <Tabs>
          <TabList aria-label="Settings">
            <Tab id="general">General</Tab>
            <Tab id="render">Rendering</Tab>
            <Tab id="input">Input</Tab>
          </TabList>
          <TabPanel id="general" className={css.muted}>
            General settings.
          </TabPanel>
          <TabPanel id="render" className={css.muted}>
            Rendering settings.
          </TabPanel>
          <TabPanel id="input" className={css.muted}>
            Input settings.
          </TabPanel>
        </Tabs>
        <Tabs variant="box">
          <TabList aria-label="Open files">
            <Tab id="main">main.ts</Tab>
            <Tab id="water">water.wgsl</Tab>
            <Tab id="readme">README.md</Tab>
          </TabList>
        </Tabs>
      </Example>
      <Example title="Toolbar" note="One tab stop: the arrow keys move between its controls.">
        <Toolbar aria-label="Tools">
          <ToggleGroup selectionMode="single" defaultSelectedKeys={["move"]} aria-label="Tool">
            <Toggle id="move">Move</Toggle>
            <Toggle id="rotate">Rotate</Toggle>
            <Toggle id="scale">Scale</Toggle>
          </ToggleGroup>
          <Separator orientation="vertical" />
          <Toggle iconOnly aria-label="Snap">
            ⌗
          </Toggle>
          <Toggle iconOnly aria-label="Wireframe">
            ◇
          </Toggle>
        </Toolbar>
      </Example>
      <Example
        title="Icon rail"
        note="Icon buttons along an edge, each named by its tooltip; a spacer sends the rest to the end."
      >
        <div style={{ display: "flex", height: "14rem" }}>
          <IconRail aria-label="Views">
            <IconRailItem
              label="Library"
              icon={<LibraryIcon />}
              pressed={railOn === "library"}
              onPress={() => setRailOn("library")}
            />
            <IconRailItem
              label="Search"
              icon={<SearchIcon />}
              pressed={railOn === "search"}
              onPress={() => setRailOn("search")}
            />
            <IconRailSeparator />
            <IconRailItem label="Profiler" icon={<ProfilerIcon />} />
            <IconRailSpacer />
            <IconRailItem label="Help" icon={<HelpIcon />} />
          </IconRail>
        </div>
      </Example>
      <Example
        title="Trees"
        note="A scene's hierarchy with several selected, and a site's pages with links."
        layout="columns"
      >
        <Tree
          aria-label="Scene"
          defaultExpandedKeys={["world", "terrain"]}
          selectionMode="multiple"
        >
          <TreeItem id="world" title="World">
            <TreeItem id="terrain" title="Terrain">
              <TreeItem id="grass" title="Grass" />
              <TreeItem id="river" title="River" />
            </TreeItem>
            <TreeItem id="camera" title="Camera" />
            <TreeItem id="lights" title="Lights">
              <TreeItem id="sun" title="Sun" />
            </TreeItem>
          </TreeItem>
        </Tree>
        {/* A router of its own: following a link here marks it, without leaving the page. */}
        <RouterProvider navigate={setRoute}>
          <NavigationTree aria-label="Docs" defaultExpandedKeys={["guides"]} selectedRoute={route}>
            <NavigationTreeItem id="start" title="Getting started" href="/start" />
            <NavigationTreeItem id="guides" title="Guides">
              <NavigationTreeItem id="themes" title="Themes" href="/guides/themes" />
              <NavigationTreeItem id="docking" title="Docking" href="/guides/docking" />
            </NavigationTreeItem>
            <NavigationTreeItem id="api" title="API" href="/api" />
          </NavigationTree>
        </RouterProvider>
      </Example>
      <Example title="Breadcrumbs and links" layout="column">
        <Breadcrumbs>
          <Breadcrumb href="#/navigation">Projects</Breadcrumb>
          <Breadcrumb href="#/navigation">Island</Breadcrumb>
          <Breadcrumb>forest.scene</Breadcrumb>
        </Breadcrumbs>
        <p className={css.muted} style={{ margin: 0 }}>
          A <Link href="#/navigation">link</Link> in running text, and a{" "}
          <Link isDisabled>disabled</Link> one.
        </p>
      </Example>
      <Example title="Foldouts" note="In a group, opening one closes the others." layout="column">
        <div className={css.narrow}>
          <FoldoutGroup defaultExpandedKeys={["lighting"]}>
            <Foldout id="lighting" title="Lighting">
              <span className={css.muted}>Sun, sky and exposure.</span>
            </Foldout>
            <Foldout id="physics" title="Physics">
              <span className={css.muted}>Gravity, friction.</span>
            </Foldout>
            <Foldout id="audio" title="Audio">
              <span className={css.muted}>Mixer and buses.</span>
            </Foldout>
          </FoldoutGroup>
        </div>
      </Example>
    </Page>
  );
}

/** An inspector: inline fields line up as property rows, sections fold. */
export function Inspector() {
  const [position, setPosition] = useState([12, -3, 0.5]);
  return (
    <>
      <Foldout title="Transform" defaultExpanded>
        <VectorField
          layout="inline"
          label="Position"
          value={position}
          onChange={setPosition}
          step={0.5}
        />
        <NumberField
          layout="inline"
          label="Rotation"
          defaultValue={45}
          minValue={0}
          maxValue={360}
        />
        <NumberField layout="inline" label="Scale" defaultValue={1} step={0.1} />
      </Foldout>
      <Foldout title="Water" defaultExpanded>
        <Select layout="inline" label="Flow" defaultSelectedKey="liquid">
          <Option id="none">None</Option>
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
        <TextField layout="inline" label="Tag" defaultValue="river" />
      </Foldout>
      <Foldout title="Advanced">
        <Switch>Debug draw</Switch>
      </Foldout>
    </>
  );
}

export function LayoutPage() {
  return (
    <Page
      title="Layout"
      lead="Panels that nest, split views that resize and collapse, and inspectors whose fields line up as rows."
    >
      <Example
        title="Panels"
        note="Bordered, borderless, elevated: depth and corners come from the panel they are in."
      >
        {(["bordered", "borderless", "elevated"] as const).map((variant) => (
          <Panel key={variant} variant={variant} depth={0} padding="sm" radius="xl">
            <Panel variant={variant} padding="sm">
              <Panel variant={variant} padding="lg">
                <span className={css.muted}>{variant}</span>
              </Panel>
            </Panel>
          </Panel>
        ))}
      </Example>
      <Example
        title="Split view"
        note="Drag a line; the navigation collapses past its minimum. Focus a line and use the arrows."
        layout="fill"
      >
        <div className={css.splitFrame}>
          <SplitView>
            <Pane
              label="Navigation"
              defaultSize={180}
              minSize={140}
              maxSize={300}
              collapsible
              collapsedSize={0}
            >
              <div className={css.paneText}>Navigation: drag the line left to collapse it.</div>
            </Pane>
            <Pane label="Content" minSize={160}>
              <SplitView direction="column">
                <Pane minSize={60}>
                  <div className={css.paneText}>Content: it takes what the others leave.</div>
                </Pane>
                <Pane label="Details" defaultSize={80} minSize={48}>
                  <div className={css.paneText}>Details, below.</div>
                </Pane>
              </SplitView>
            </Pane>
            <Pane label="Aside" defaultSize={200} minSize={120}>
              <div className={css.paneText}>Aside.</div>
            </Pane>
          </SplitView>
        </div>
      </Example>
      <Example
        title="Inspector"
        note={`Fields with layout="inline" line up as property rows; drag a number's label to scrub it.`}
        layout="column"
      >
        <div className={css.narrow} style={{ maxWidth: "22rem" }}>
          <Inspector />
        </div>
      </Example>
    </Page>
  );
}
