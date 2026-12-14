import { sprinkles } from "@membrillo/design/styles/sprinkles";
import {
  Autocomplete,
  Breadcrumb,
  Breadcrumbs,
  Button,
  Calendar,
  Cell,
  Checkbox,
  CheckboxGroup,
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  ColorWheel,
  Column,
  DateField,
  DatePicker,
  DateRangePicker,
  DropZone,
  FileTrigger,
  Foldout,
  FoldoutGroup,
  Form,
  GridList,
  GridListItem,
  Link,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Meter,
  NavigationTree,
  NavigationTreeItem,
  Pane,
  ProgressBar,
  RangeCalendar,
  RouterProvider,
  Row,
  SearchField,
  Knob,
  Slider,
  Spinner,
  SplitView,
  Table,
  TableBody,
  TableContainer,
  TableHeader,
  Tag,
  TagGroup,
  TextArea,
  TextField,
  TimeField,
  TokenField,
  TokenFieldValue,
  VectorField,
  isFileDropItem,
  parseColor,
  parseTime,
  today,
  getLocalTimeZone,
  useDragAndDrop,
  useFilter,
  useListData,
  type SortDescriptor,
} from "@membrillo/ui";
import { useEffect, useMemo, useState, type ReactNode } from "react";

/** The rest of React Aria's catalogue, under membrillo's look. */

const row = sprinkles({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2" });
const stack = sprinkles({ display: "grid", gap: "4" });
const top = { alignContent: "start" } as const;
const muted = sprinkles({ color: "muted", fontSize: "sm" });

function Columns({ min = "14rem", children }: { min?: string; children: ReactNode }) {
  return (
    <div
      className={sprinkles({ display: "grid", gap: "6" })}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${min}, 1fr))` }}
    >
      {children}
    </div>
  );
}

type Segments = Parameters<TokenFieldValue<string>["replaceRangeWithSegments"]>[2];

/** Text split into plain runs and #words, the words as tokens. */
const hashSegments = (text: string): Segments =>
  text.split(/(#\w+)/).flatMap((part): Segments => {
    if (!part) return [];
    return part.startsWith("#")
      ? [{ type: "token", text: part, value: part.slice(1) }]
      : [{ type: "text", text: part }];
  });

/** Words starting with # become tokens as they are typed. */
class HashTags extends TokenFieldValue<string> {
  protected override tokenize(text: string): Segments {
    return hashSegments(text);
  }
}

export function MoreFields() {
  const [tags, setTags] = useState(
    () => new HashTags(hashSegments("Water flows #downhill and pools in #basins ")),
  );
  return (
    <Columns>
      <div className={stack} style={top}>
        <TextArea label="Notes" placeholder="What this scene is for…" rows={3} />
        <SearchField label="Search" placeholder="Find a layer" />
        <TokenField
          label="Tags — type #word"
          value={tags}
          onChange={setTags}
          description={`Tokens: ${tags.segments.filter((s) => s.type === "token").length}`}
        />
      </div>
      <div className={stack} style={top}>
        <CheckboxGroup label="Layers" defaultValue={["terrain", "water"]}>
          <Checkbox value="terrain">Terrain</Checkbox>
          <Checkbox value="water">Water</Checkbox>
          <Checkbox value="fire">Fire</Checkbox>
        </CheckboxGroup>
        <Slider label="Height band" defaultValue={[20, 65]} />
        <Knobs />
        <Vector />
      </div>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <TextField label="Email" name="email" type="email" isRequired />
        <TextField label="Project" name="project" isRequired minLength={3} />
        <div className={row}>
          <Button type="submit" intent="primary" size="sm">
            Create
          </Button>
          <Button type="reset" size="sm">
            Reset
          </Button>
        </div>
        <span className={muted}>Native validation: submit it empty.</span>
      </Form>
    </Columns>
  );
}

const swatches = ["#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0090ff", "#8e4ec6", "#1c2024"];

export function Colors() {
  const [color, setColor] = useState(() => parseColor("hsb(200, 70%, 85%)"));
  return (
    <Columns>
      <div className={stack} style={top}>
        <ColorPicker label="Water tint" defaultValue="#2b8ac6" swatches={swatches} hasAlpha />
        <ColorPicker label="Fog" defaultValue="#c8d3dd" />
        <ColorSwatchPicker colors={swatches} aria-label="Palette" defaultValue="#0090ff" />
      </div>
      <div className={stack} style={top}>
        <ColorArea value={color} onChange={setColor} xChannel="saturation" yChannel="brightness" />
        <ColorSlider label="Hue" channel="hue" value={color} onChange={setColor} />
        <ColorSlider label="Alpha" channel="alpha" value={color} onChange={setColor} />
        <div className={row}>
          <ColorSwatch color={color} />
          <ColorField aria-label="Hex" value={color} onChange={(next) => next && setColor(next)} />
        </div>
      </div>
      <div className={stack} style={{ justifyItems: "center" }}>
        <ColorWheel value={color} onChange={setColor} />
        <span className={muted}>All three edit one colour.</span>
      </div>
    </Columns>
  );
}

export function Dates() {
  const now = today(getLocalTimeZone());
  return (
    <Columns min="16rem">
      <div className={stack} style={top}>
        <DateField label="Created" defaultValue={now} />
        <TimeField label="Alarm" defaultValue={parseTime("07:30")} />
        <DatePicker label="Due" defaultValue={now.add({ days: 7 })} />
        <DateRangePicker label="Sprint" defaultValue={{ start: now, end: now.add({ days: 13 }) }} />
      </div>
      <Calendar aria-label="Day" defaultValue={now} />
      <RangeCalendar
        aria-label="Trip"
        defaultValue={{ start: now.add({ days: 2 }), end: now.add({ days: 6 }) }}
      />
    </Columns>
  );
}

interface Asset {
  id: string;
  name: string;
  kind: string;
  size: number;
}

const assets: Asset[] = [
  { id: "a", name: "grass.png", kind: "Texture", size: 412 },
  { id: "b", name: "river.wgsl", kind: "Shader", size: 9 },
  { id: "c", name: "forest.scene", kind: "Scene", size: 1820 },
  { id: "d", name: "splash.wav", kind: "Audio", size: 233 },
  { id: "e", name: "rock.glb", kind: "Model", size: 3071 },
];

function AssetTable() {
  const [sort, setSort] = useState<SortDescriptor>({ column: "name", direction: "ascending" });
  const rows = useMemo(() => {
    const key = sort.column as keyof Asset;
    const sorted = assets.toSorted((a, b) =>
      typeof a[key] === "number"
        ? (a[key] as number) - (b[key] as number)
        : String(a[key]).localeCompare(String(b[key])),
    );
    return sort.direction === "descending" ? sorted.reverse() : sorted;
  }, [sort]);
  return (
    <TableContainer style={{ maxHeight: "14rem" }}>
      <Table
        aria-label="Assets"
        selectionMode="multiple"
        sortDescriptor={sort}
        onSortChange={setSort}
      >
        <TableHeader>
          <Column id="name" isRowHeader allowsSorting allowsResizing>
            Name
          </Column>
          <Column id="kind" allowsSorting allowsResizing>
            Kind
          </Column>
          <Column id="size" allowsSorting>
            Size (KB)
          </Column>
        </TableHeader>
        <TableBody items={rows}>
          {(asset) => (
            <Row id={asset.id}>
              <Cell>{asset.name}</Cell>
              <Cell>{asset.kind}</Cell>
              <Cell>{asset.size}</Cell>
            </Row>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function Layers() {
  const list = useListData({
    initialItems: [
      { id: "fx", name: "Effects" },
      { id: "water", name: "Water" },
      { id: "terrain", name: "Terrain" },
      { id: "sky", name: "Sky" },
    ],
  });
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((key) => ({ "text/plain": list.getItem(key)!.name })),
    onReorder(event) {
      if (event.target.dropPosition === "before") list.moveBefore(event.target.key, event.keys);
      else if (event.target.dropPosition === "after") list.moveAfter(event.target.key, event.keys);
    },
  });
  return (
    <GridList
      aria-label="Layers"
      items={list.items}
      selectionMode="multiple"
      defaultSelectedKeys={["water"]}
      dragAndDropHooks={dragAndDropHooks}
    >
      {(layer) => <GridListItem>{layer.name}</GridListItem>}
    </GridList>
  );
}

function Filters() {
  const list = useListData({
    initialItems: [
      { id: "liquid", name: "Liquid" },
      { id: "solid", name: "Solid" },
      { id: "gas", name: "Gas" },
      { id: "burning", name: "Burning" },
    ],
  });
  return (
    <TagGroup
      label="Filters"
      items={list.items}
      onRemove={(keys) => list.remove(...keys)}
      selectionMode="multiple"
      renderEmptyState={() => <span className={muted}>No filters</span>}
    >
      {(item) => <Tag>{item.name}</Tag>}
    </TagGroup>
  );
}

export function Collections() {
  return (
    <div className={stack} style={top}>
      <AssetTable />
      <Columns min="12rem">
        <ListBox aria-label="Materials" selectionMode="single" defaultSelectedKeys={["water"]}>
          <ListBoxSection title="Liquids">
            <ListBoxItem id="water">Water</ListBoxItem>
            <ListBoxItem id="lava">Lava</ListBoxItem>
          </ListBoxSection>
          <ListBoxSection title="Solids">
            <ListBoxItem id="sand">Sand</ListBoxItem>
            <ListBoxItem id="stone">Stone</ListBoxItem>
          </ListBoxSection>
        </ListBox>
        <div className={stack} style={top}>
          <Layers />
          <span className={muted}>Drag the handles to reorder.</span>
        </div>
        <Filters />
      </Columns>
    </div>
  );
}

const commands = [
  "Add layer",
  "Bake lighting",
  "Clear selection",
  "Duplicate",
  "Export as PNG",
  "Flip horizontally",
  "Group",
  "Toggle grid",
];

export function MoreNavigation() {
  const { contains } = useFilter({ sensitivity: "base" });
  const [route, setRoute] = useState("/guides/themes");
  return (
    <Columns min="15rem">
      <div className={stack} style={top}>
        <Breadcrumbs>
          <Breadcrumb href="#">Projects</Breadcrumb>
          <Breadcrumb href="#">board-space</Breadcrumb>
          <Breadcrumb>forest.scene</Breadcrumb>
        </Breadcrumbs>
        <p className={muted} style={{ margin: 0 }}>
          A <Link href="#components">link</Link> in running text, and a{" "}
          <Link isDisabled>disabled</Link> one.
        </p>
        <FoldoutGroup defaultExpandedKeys={["lighting"]}>
          <Foldout id="lighting" title="Lighting">
            <span className={muted}>Opening another closes this one.</span>
          </Foldout>
          <Foldout id="physics" title="Physics">
            <span className={muted}>Gravity, friction.</span>
          </Foldout>
          <Foldout id="audio" title="Audio">
            <span className={muted}>Mixer and buses.</span>
          </Foldout>
        </FoldoutGroup>
      </div>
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
      <Autocomplete filter={contains}>
        <div className={stack} style={{ gap: 6 }}>
          <SearchField aria-label="Commands" placeholder="Filter commands" />
          <ListBox aria-label="Commands" style={{ maxHeight: "10rem" }}>
            {commands.map((name) => (
              <ListBoxItem key={name} id={name}>
                {name}
              </ListBoxItem>
            ))}
          </ListBox>
        </div>
      </Autocomplete>
    </Columns>
  );
}

/** A progress that loops, as a long task would. */
function useLoopingProgress() {
  const [value, setValue] = useState(10);
  useEffect(() => {
    const timer = setInterval(() => setValue((v) => (v >= 100 ? 0 : v + 5)), 400);
    return () => clearInterval(timer);
  }, []);
  return value;
}

export function Feedback() {
  const progress = useLoopingProgress();
  const [files, setFiles] = useState<string[]>([]);
  return (
    <Columns>
      <div className={stack} style={top}>
        <ProgressBar label="Baking" value={progress} />
        <ProgressBar label="Connecting" isIndeterminate />
        <div className={row}>
          <Spinner /> <span className={muted}>Loading assets</span>
        </div>
      </div>
      <div className={stack} style={top}>
        <Meter label="Storage" value={42} />
        <Meter label="Memory" value={78} />
        <Meter label="Frame budget" value={96} />
      </div>
      <div className={stack} style={top}>
        <DropZone
          onDrop={async (event) => {
            const dropped = event.items.filter(isFileDropItem).map((item) => item.name);
            setFiles(dropped);
          }}
        >
          <span>{files.length ? files.join(", ") : "Drop files here"}</span>
          <FileTrigger
            allowsMultiple
            onSelect={(list) => setFiles(Array.from(list ?? [], (f) => f.name))}
          >
            <Button size="sm">Browse…</Button>
          </FileTrigger>
        </DropZone>
      </div>
    </Columns>
  );
}

function Vector() {
  const [position, setPosition] = useState([12, -3, 0.5]);
  return (
    <VectorField
      label="Position"
      value={position}
      onChange={setPosition}
      step={0.5}
      mixed={[false, false, true]}
    />
  );
}

const paneText = sprinkles({ padding: "3", fontSize: "sm" });

/** A site's or an app's layout: a nav that collapses, the content, an aside. */
export function Layouts() {
  return (
    <div className={stack}>
      <div
        style={{
          height: "14rem",
          border: "1px solid",
          borderColor: "inherit",
          borderRadius: 8,
          overflow: "hidden",
        }}
        className={sprinkles({ color: "muted" })}
      >
        <SplitView>
          <Pane
            label="Navigation"
            defaultSize={180}
            minSize={140}
            maxSize={300}
            collapsible
            collapsedSize={0}
          >
            <div className={paneText}>
              Navigation: drag the line left to collapse it, double-click it or press Enter on it to
              open it again.
            </div>
          </Pane>
          <Pane label="Content" minSize={160}>
            <SplitView direction="column">
              <Pane minSize={60}>
                <div className={paneText}>Content: flexible, it takes what the others leave.</div>
              </Pane>
              <Pane label="Details" defaultSize={80} minSize={48}>
                <div className={paneText}>Details, below.</div>
              </Pane>
            </SplitView>
          </Pane>
          <Pane label="Aside" defaultSize={200} minSize={120}>
            <div className={paneText}>Aside: focus a line and use the arrows, Home or End.</div>
          </Pane>
        </SplitView>
      </div>
    </div>
  );
}

/** Knobs, a synth's: a level from its min, a pan from its middle, three sizes. */
function Knobs() {
  const [cutoff, setCutoff] = useState(0.6);
  const [pan, setPan] = useState(0);
  const [drive, setDrive] = useState(30);
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "end" }}>
      <Knob label="Cutoff" size="lg" value={cutoff} onChange={setCutoff} defaultValue={0.5} />
      <Knob
        label="Pan"
        value={pan}
        onChange={setPan}
        minValue={-1}
        maxValue={1}
        step={0.01}
        bipolar
        defaultValue={0}
      />
      <Knob
        label="Drive"
        size="sm"
        value={drive}
        onChange={setDrive}
        minValue={0}
        maxValue={100}
        step={1}
        format={(v) => `${v}%`}
      />
    </div>
  );
}
