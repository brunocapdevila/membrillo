import { sprinkles } from "@membrillo/design/styles/sprinkles";
import {
  Button,
  Checkbox,
  ComboBox,
  Dialog,
  DialogBody,
  DialogTrigger,
  Foldout,
  Kbd,
  Modal,
  NumberField,
  Option,
  Radio,
  RadioGroup,
  Select,
  Separator,
  Slider,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TextField,
  Toasts,
  Toggle,
  ToggleGroup,
  Toolbar,
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeItem,
  toasts,
  Menu,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
  Panel,
  Popover,
  Submenu,
} from "@membrillo/ui";
import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NodeGraph } from "./node-graph-demo.tsx";
import {
  Collections,
  Colors,
  Dates,
  Feedback,
  Layouts,
  MoreFields,
  MoreNavigation,
} from "./ui-components-more.tsx";

const intents = ["primary", "secondary", "ghost", "danger"] as const;
const sizes = ["xs", "sm", "md", "lg"] as const;

const row = sprinkles({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2" });
const stack = sprinkles({ display: "grid", gap: "4" });
const muted = sprinkles({ color: "muted", fontSize: "sm" });

function Buttons() {
  const [pinned, setPinned] = useState(false);
  return (
    <div className={stack}>
      {sizes.map((size) => (
        <div key={size} className={row}>
          {intents.map((intent) => (
            <Button key={intent} intent={intent} size={size}>
              {intent} {size}
            </Button>
          ))}
          <Button size={size} iconOnly aria-label="Add">
            +
          </Button>
          <Button size={size} isDisabled>
            disabled
          </Button>
        </div>
      ))}
      <div className={row}>
        <Button intent="ghost" aria-pressed={pinned} onPress={() => setPinned(!pinned)}>
          {pinned ? "Pinned" : "Pin"}
        </Button>
        <span className={muted}>a toggle: ghost with aria-pressed</span>
      </div>
    </div>
  );
}

function FileMenu() {
  const [last, setLast] = useState("nothing yet");
  const [grid, setGrid] = useState(new Set(["snap"]));
  return (
    <div className={row}>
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
              <Submenu trigger={<MenuItem id="older">Older</MenuItem>}>
                <MenuItem id="desert">desert.scene</MenuItem>
                <MenuItem id="tundra">tundra.scene</MenuItem>
              </Submenu>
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
      <DialogTrigger>
        <Button>Popover</Button>
        <Popover placement="bottom start">
          <Dialog className={sprinkles({ padding: "2", fontSize: "sm" })} aria-label="About">
            A plain popover: Escape or a click outside closes it, focus returns to its button.
          </Dialog>
        </Popover>
      </DialogTrigger>
      <span className={muted}>last action: {last}</span>
    </div>
  );
}

function Panels() {
  return (
    <div className={row}>
      {(["bordered", "borderless", "elevated"] as const).map((variant) => (
        <Panel key={variant} variant={variant} depth={0} padding="sm" radius="xl">
          <Panel variant={variant} padding="sm">
            <Panel variant={variant} padding="sm">
              <Panel variant={variant} padding="lg">
                <span className={muted}>{variant}: depth and corners from context</span>
              </Panel>
            </Panel>
          </Panel>
        </Panel>
      ))}
    </div>
  );
}

const grid = sprinkles({ display: "grid", gap: "4" });
const columns = `${sprinkles({ display: "grid", gap: "6" })}`;

function Fields() {
  return (
    <div
      className={columns}
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))" }}
    >
      <div className={grid}>
        <TextField
          label="Name"
          placeholder="Untitled scene"
          description="Shown in the title bar."
        />
        <TextField label="Seed" defaultValue="abc" isInvalid errorMessage="Seeds are numbers." />
        <NumberField label="Speed — drag me" defaultValue={1.5} step={0.1} minValue={0} />
        <NumberField label="Count" defaultValue={4} minValue={0} maxValue={64} steppers />
      </div>
      <div className={grid}>
        <Select label="Material" defaultSelectedKey="water">
          <Option id="grass">Grass</Option>
          <Option id="water">Water</Option>
          <Option id="sand">Sand</Option>
          <Option id="lava">Lava</Option>
        </Select>
        <ComboBox label="Font" placeholder="Search fonts…">
          <Option id="inter">Inter</Option>
          <Option id="jetbrains">JetBrains Mono</Option>
          <Option id="ibm">IBM Plex Sans</Option>
          <Option id="geist">Geist</Option>
        </ComboBox>
        <Slider label="Opacity" defaultValue={70} />
      </div>
      <div className={grid}>
        <Checkbox defaultSelected>Cast shadows</Checkbox>
        <Checkbox isIndeterminate>Some layers visible</Checkbox>
        <Switch defaultSelected>Snap to grid</Switch>
        <RadioGroup label="Gizmo space" defaultValue="world">
          <Radio value="world">World</Radio>
          <Radio value="local">Local</Radio>
        </RadioGroup>
      </div>
    </div>
  );
}

/** An inspector: inline fields line up as property rows, sections fold. */
function Inspector() {
  return (
    <Panel variant="bordered" depth={1} padding="sm" radius="lg" style={{ maxWidth: "22rem" }}>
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
    </Panel>
  );
}

function Overlays() {
  return (
    <div className={row}>
      <TooltipTrigger delay={300}>
        <Button>Hover me</Button>
        <Tooltip>Tooltips wait, then show; they hide on Escape.</Tooltip>
      </TooltipTrigger>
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
            <p className={muted} style={{ margin: 0 }}>
              Its layers and history go with it. This cannot be undone.
            </p>
          </DialogBody>
        </Modal>
      </DialogTrigger>
      <Button
        onPress={() =>
          toasts.add({ title: "Saved", description: "All changes are on disk." }, { timeout: 3000 })
        }
      >
        Toast
      </Button>
      <span className={muted}>
        Command palette: <Kbd>⌘</Kbd> <Kbd>⇧</Kbd> <Kbd>P</Kbd>
      </span>
    </div>
  );
}

function Navigation() {
  return (
    <div
      className={columns}
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))" }}
    >
      <div className={grid}>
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
        <Tabs>
          <TabList aria-label="Settings">
            <Tab id="general">General</Tab>
            <Tab id="render">Rendering</Tab>
            <Tab id="input">Input</Tab>
          </TabList>
          <TabPanel id="general" className={muted}>
            General settings.
          </TabPanel>
          <TabPanel id="render" className={muted}>
            Rendering settings.
          </TabPanel>
          <TabPanel id="input" className={muted}>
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
      </div>
      <Panel variant="bordered" depth={1} padding="sm" radius="lg">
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
      </Panel>
    </div>
  );
}

const groupHeading = sprinkles({ fontSize: "md", fontWeight: "semibold" });

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={stack} aria-label={title}>
      <h3 className={groupHeading} style={{ margin: 0 }}>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** The React half of the kitchen sink, mounted into `container`. */
export function mountComponents(container: HTMLElement) {
  createRoot(container).render(
    <StrictMode>
      <div className={stack} style={{ gap: "2.5rem" }}>
        <Group title="Menus and buttons">
          <FileMenu />
          <Buttons />
        </Group>
        <Group title="Fields">
          <Fields />
          <MoreFields />
        </Group>
        <Group title="Colour">
          <Colors />
        </Group>
        <Group title="Dates and times">
          <Dates />
        </Group>
        <Group title="Collections">
          <Collections />
        </Group>
        <Group title="Navigation">
          <Navigation />
          <MoreNavigation />
        </Group>
        <Group title="Layout">
          <Layouts />
        </Group>
        <Group title="Progress and files">
          <Feedback />
        </Group>
        <Group title="Overlays">
          <Overlays />
        </Group>
        <Group title="Inspector">
          <div className={row} style={{ alignItems: "flex-start" }}>
            <Inspector />
          </div>
        </Group>
        <Group title="Panels">
          <Panels />
        </Group>
        <Group title="Node graph">
          <NodeGraph />
        </Group>
        <Toasts />
      </div>
    </StrictMode>,
  );
}
