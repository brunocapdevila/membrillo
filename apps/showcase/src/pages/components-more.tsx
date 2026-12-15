import {
  Autocomplete,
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
  ComboBox,
  DateField,
  DatePicker,
  DateRangePicker,
  DropZone,
  FileTrigger,
  Form,
  GridList,
  GridListItem,
  Knob,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Meter,
  NumberField,
  Option,
  ProgressBar,
  Radio,
  RadioGroup,
  RangeCalendar,
  Row,
  SearchField,
  Select,
  Slider,
  Spinner,
  Switch,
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
  getLocalTimeZone,
  isFileDropItem,
  parseColor,
  parseTime,
  today,
  useDragAndDrop,
  useFilter,
  useListData,
  type SortDescriptor,
} from "@membrillo/ui";
import { useEffect, useMemo, useState } from "react";
import * as css from "../app.css.ts";
import { Example, Page } from "../page.tsx";

/** Fields, controls, colour, dates, collections and feedback. */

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

export function TextFieldsPage() {
  const [tags, setTags] = useState(
    () => new HashTags(hashSegments("Water flows #downhill and pools in #basins ")),
  );
  return (
    <Page
      title="Text fields"
      lead="Every field carries its label, description and error, so a screen reader announces them together."
    >
      <Example
        title="Text field"
        note="A description under it, or an error once it is invalid."
        layout="columns"
      >
        <TextField
          label="Name"
          placeholder="Untitled scene"
          description="Shown in the title bar."
        />
        <TextField label="Seed" defaultValue="abc" isInvalid errorMessage="Seeds are numbers." />
      </Example>
      <Example
        title="Search, notes and tokens"
        note="Type a #word in Tags: it becomes a token."
        layout="columns"
      >
        <div className={css.stack}>
          <SearchField label="Search" placeholder="Find a layer" />
          <TextArea label="Notes" placeholder="What this scene is for…" rows={3} />
        </div>
        <TokenField
          label="Tags"
          value={tags}
          onChange={setTags}
          description={`${tags.segments.filter((s) => s.type === "token").length} tokens`}
        />
      </Example>
      <Example
        title="Forms"
        note="Native validation, in membrillo's look: submit it empty."
        layout="column"
      >
        <Form className={css.narrow} onSubmit={(event) => event.preventDefault()}>
          <TextField label="Email" name="email" type="email" isRequired />
          <TextField label="Project" name="project" isRequired minLength={3} />
          <div className={css.row}>
            <Button type="submit" intent="primary">
              Create
            </Button>
            <Button type="reset">Reset</Button>
          </div>
        </Form>
      </Example>
    </Page>
  );
}

function Knobs() {
  const [cutoff, setCutoff] = useState(0.6);
  const [pan, setPan] = useState(0);
  const [drive, setDrive] = useState(30);
  return (
    <div className={css.row} style={{ alignItems: "end", gap: 24 }}>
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

export function NumbersPage() {
  const [position, setPosition] = useState([12, -3, 0.5]);
  return (
    <Page
      title="Numbers"
      lead="The controls a tool lives on: fields you drag to scrub, sliders, knobs, and vectors edited axis by axis."
    >
      <Example
        title="Number fields"
        note="Drag the label left and right to scrub; Shift for big steps, Alt for fine ones."
        layout="columns"
      >
        <NumberField label="Speed" defaultValue={1.5} step={0.1} minValue={0} />
        <NumberField label="Count" defaultValue={4} minValue={0} maxValue={64} steppers />
      </Example>
      <Example title="Sliders" note="One value, or a range." layout="columns">
        <Slider label="Opacity" defaultValue={70} />
        <Slider label="Height band" defaultValue={[20, 65]} />
        <Slider label="Small, for a dense row" size="sm" defaultValue={40} />
      </Example>
      <Example
        title="Knobs"
        note="Drag up and down. A bipolar knob fills from its middle; double-click resets it."
      >
        <Knobs />
      </Example>
      <Example
        title="Vector field"
        note="One field per axis; an axis shown mixed when a selection disagrees on it."
        layout="column"
      >
        <div className={css.narrow}>
          <VectorField
            label="Position"
            value={position}
            onChange={setPosition}
            step={0.5}
            mixed={[false, false, true]}
          />
        </div>
      </Example>
    </Page>
  );
}

export function ChoicesPage() {
  return (
    <Page title="Choices" lead="Checkboxes, switches, radios, selects and combo boxes.">
      <Example title="Checkboxes and switches" layout="columns">
        <div className={css.stack}>
          <Checkbox defaultSelected>Cast shadows</Checkbox>
          <Checkbox isIndeterminate>Some layers visible</Checkbox>
          <Switch defaultSelected>Snap to grid</Switch>
        </div>
        <CheckboxGroup label="Layers" defaultValue={["terrain", "water"]}>
          <Checkbox value="terrain">Terrain</Checkbox>
          <Checkbox value="water">Water</Checkbox>
          <Checkbox value="fire">Fire</Checkbox>
        </CheckboxGroup>
        <RadioGroup label="Gizmo space" defaultValue="world">
          <Radio value="world">World</Radio>
          <Radio value="local">Local</Radio>
        </RadioGroup>
      </Example>
      <Example
        title="Select and combo box"
        note="A combo box filters as you type."
        layout="columns"
      >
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
      </Example>
    </Page>
  );
}

const swatches = ["#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0090ff", "#8e4ec6", "#1c2024"];

export function ColourPickersPage() {
  const [color, setColor] = useState(() => parseColor("hsb(200, 70%, 85%)"));
  return (
    <Page
      title="Colour pickers"
      lead="Pickers, swatches, areas, sliders and a wheel, in any colour space React Aria knows."
    >
      <Example
        title="Pickers and swatches"
        note="A picker opens its editor in a popover."
        layout="columns"
      >
        <ColorPicker label="Water tint" defaultValue="#2b8ac6" swatches={swatches} hasAlpha />
        <ColorPicker label="Fog" defaultValue="#c8d3dd" />
        <ColorSwatchPicker colors={swatches} aria-label="Palette" defaultValue="#0090ff" />
      </Example>
      <Example
        title="One colour, three editors"
        note="The area, the sliders and the wheel all edit the same colour."
        layout="columns"
      >
        <div className={css.stack}>
          <ColorArea
            value={color}
            onChange={setColor}
            xChannel="saturation"
            yChannel="brightness"
          />
          <ColorSlider label="Hue" channel="hue" value={color} onChange={setColor} />
          <ColorSlider label="Alpha" channel="alpha" value={color} onChange={setColor} />
          <div className={css.row}>
            <ColorSwatch color={color} />
            <ColorField
              aria-label="Hex"
              value={color}
              onChange={(next) => next && setColor(next)}
            />
          </div>
        </div>
        <ColorWheel value={color} onChange={setColor} />
      </Example>
    </Page>
  );
}

export function DatesPage() {
  const now = today(getLocalTimeZone());
  return (
    <Page
      title="Dates and times"
      lead="Fields typed segment by segment, pickers with a calendar, and ranges, in the reader's locale."
    >
      <Example title="Fields and pickers" layout="columns">
        <DateField label="Created" defaultValue={now} />
        <TimeField label="Alarm" defaultValue={parseTime("07:30")} />
        <DatePicker label="Due" defaultValue={now.add({ days: 7 })} />
        <DateRangePicker label="Sprint" defaultValue={{ start: now, end: now.add({ days: 13 }) }} />
      </Example>
      <Example title="Calendars" note="A day, and a range." layout="columns">
        <Calendar aria-label="Day" defaultValue={now} />
        <RangeCalendar
          aria-label="Trip"
          defaultValue={{ start: now.add({ days: 2 }), end: now.add({ days: 6 }) }}
        />
      </Example>
    </Page>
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
    <TableContainer>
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
      renderEmptyState={() => <span className={css.muted}>No filters</span>}
    >
      {(item) => <Tag>{item.name}</Tag>}
    </TagGroup>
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

function CommandFilter() {
  const { contains } = useFilter({ sensitivity: "base" });
  return (
    <Autocomplete filter={contains}>
      <div className={css.stack} style={{ gap: 6 }}>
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
  );
}

export function CollectionsPage() {
  return (
    <Page
      title="Collections"
      lead="Tables, lists and tags, with selection, sorting, filtering and drag and drop."
    >
      <Example
        title="Table"
        note="Sort by a column, resize Name and Kind, select rows with Shift and ⌘."
        layout="fill"
      >
        <AssetTable />
      </Example>
      <Example
        title="Lists"
        note="Sections in a list box; drag a layer's handle to reorder."
        layout="columns"
      >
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
        <Layers />
      </Example>
      <Example
        title="Filtering and tags"
        note="Type to filter a list; remove a tag with its × or Backspace."
        layout="columns"
      >
        <CommandFilter />
        <Filters />
      </Example>
    </Page>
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

export function FeedbackPage() {
  const progress = useLoopingProgress();
  const [files, setFiles] = useState<string[]>([]);
  return (
    <Page
      title="Feedback"
      lead="Progress for long tasks, meters for a budget, and a place to drop files."
    >
      <Example title="Progress" layout="columns">
        <ProgressBar label="Baking" value={progress} />
        <ProgressBar label="Connecting" isIndeterminate />
        <div className={css.row}>
          <Spinner /> <span className={css.muted}>Loading assets</span>
        </div>
      </Example>
      <Example
        title="Meters"
        note="A meter shows a level, not progress: it warns as it fills."
        layout="columns"
      >
        <Meter label="Storage" value={42} />
        <Meter label="Memory" value={78} />
        <Meter label="Frame budget" value={96} />
      </Example>
      <Example title="Drop zone" note="Drop files on it, or browse." layout="column">
        <DropZone
          onDrop={async (event) => {
            setFiles(event.items.filter(isFileDropItem).map((item) => item.name));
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
      </Example>
    </Page>
  );
}
