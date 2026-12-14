import {
  colorMode,
  density,
  rampSteps,
  radiusAround,
  stockTokens,
  vars,
  type Intent,
} from "@membrillo/design/theme";
import { mountEditor } from "./design-system-editor.tsx";
import { mountInspectorDemo } from "./inspector-demo.tsx";
import { mountComponents } from "./ui-components.tsx";
import { mountWorkbench } from "./workbench-demo.tsx";
import * as css from "./ui.css.ts";

/**
 * The membrillo kitchen sink: every token of the theme layer, under any
 * design system, colour mode and density.
 */

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  ...children: (Node | string)[]
) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

const section = (title: string, note: string, ...children: Node[]) =>
  element(
    "section",
    "",
    element("h2", css.heading, title),
    element("p", css.muted, note),
    ...children,
  );

const sink = document.getElementById("sink") as HTMLElement;
sink.className = css.page;

const choices = { mode: colorMode.system, density: density.regular };
// On the root, so the page behind the sink follows the mode too.
const apply = () => {
  document.documentElement.className = [choices.mode, choices.density].join(" ");
};

function choiceGroup(
  label: string,
  options: Record<string, string>,
  pick: (value: string) => void,
) {
  const group = element("div", css.choice, element("span", css.muted, label));
  const buttons = Object.entries(options).map(([name, value], index) => {
    const button = element("button", css.option, name);
    button.setAttribute("aria-pressed", String(index === 0));
    button.addEventListener("click", () => {
      for (const other of buttons) other.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      pick(value);
      apply();
    });
    return button;
  });
  group.append(...buttons);
  return group;
}

const toolbar = element(
  "div",
  css.toolbar,
  element("strong", "", "membrillo"),
  choiceGroup(
    "Mode",
    { system: colorMode.system, light: colorMode.light, dark: colorMode.dark },
    (v) => (choices.mode = v),
  ),
  choiceGroup(
    "Density",
    { regular: density.regular, compact: density.compact, comfortable: density.comfortable },
    (v) => (choices.density = v),
  ),
);

const ramps = Object.keys(stockTokens.color.palette).map((name) =>
  element(
    "div",
    css.rampRow,
    element("span", css.muted, name),
    ...rampSteps.map((step) => {
      const chip = element("div", css.swatch);
      chip.style.background = vars.color.palette[name as "neutral" | Intent][step];
      chip.title = `${name} ${step}`;
      return chip;
    }),
  ),
);

const intents = (Object.keys(stockTokens.color.intent) as Intent[]).map((name) => {
  const colors = vars.color.intent[name];
  const chip = element("div", css.intentChip, element("strong", "", name));
  chip.style.background = colors.surface;
  chip.style.color = colors.text;
  chip.style.border = `1px solid ${colors.border}`;
  const fill = element("span", css.solid, "solid");
  fill.style.background = colors.solid;
  fill.style.color = colors.onSolid;
  chip.append(fill);
  return chip;
});

const deepest = 5;

/**
 * Surfaces nested `deepest` levels, each a step up the tonal ramp, with or
 * without borders. Radii are built outwards from the innermost box, so every
 * corner is concentric.
 */
function nested(style: "bordered" | "borderless", level = 0): HTMLElement {
  const outlined = style === "bordered";
  const inset = outlined ? [css.ringInset, vars.border.thin] : [css.ringInset];
  const box = element("div", `${css.ring} ${outlined ? css.outlined : ""}`);
  box.style.borderRadius = radiusAround(
    vars.radius.md,
    Array.from({ length: deepest - level }, () => inset).flat(),
  );
  box.style.background = vars.color.surface[String(level) as "0"];
  box.title = `surface ${level}`;
  box.append(
    level < deepest ? nested(style, level + 1) : element("div", css.core, `surface ${deepest}`),
  );
  return box;
}

const shadows = (["low", "medium", "high"] as const).map((level) => {
  const card = element("div", css.card, level);
  card.style.boxShadow = vars.shadow[level];
  return card;
});

// Integer-like keys come first in an object: put the scale back in order.
const spaceOrder = (key: string) => (key === "px" ? 0.25 : Number(key));
const spaceKeys = Object.keys(stockTokens.space).toSorted((a, b) => spaceOrder(a) - spaceOrder(b));
const spacing = spaceKeys.map((key) => {
  const bar = element("div", css.spaceBar);
  bar.style.width = vars.space[key as "1"];
  return element("div", css.spaceRow, element("span", css.muted, key), bar);
});

const type = Object.keys(stockTokens.font.size).map((key) => {
  const line = element("div", "", `${key} · The quick brown fox jumps over the lazy dog`);
  line.style.fontSize = vars.font.size[key as "md"];
  return line;
});

const components = element("div");
mountComponents(components);

const inspectorDemo = element("div");
mountInspectorDemo(inspectorDemo);

/**
 * The workbench, framed: mounted while its tab is open, so its keybindings
 * only listen then. Its layout outlives that, in storage.
 */
const workbenchFrame = element("div", css.workbenchFrame);
let unmountWorkbench: (() => void) | undefined;
function showWorkbench(open: boolean) {
  if (open && !unmountWorkbench) {
    unmountWorkbench = mountWorkbench(workbenchFrame, { root: workbenchFrame });
  } else if (!open && unmountWorkbench) {
    unmountWorkbench();
    unmountWorkbench = undefined;
  }
}

const pages = {
  components: [
    section(
      "Components",
      "@membrillo/ui: React Aria behaviour under @membrillo/design's recipes. Try the keyboard.",
      components,
    ),
  ],
  inspector: [
    section(
      "Object inspector",
      "@membrillo/inspector-object-react: every field from a Zod schema or a plain value, in rows and foldouts. Drag a number's label to scrub it; ⌘Z undoes, a drag as one step.",
      inspectorDemo,
    ),
  ],
  "design system": [
    section("Palette", "OKLCH ramps generated from a hue and a chroma per seed.", ...ramps),
    section(
      "Intents",
      "Solid, text, surface and border of each intent.",
      element("div", css.row, ...intents),
    ),
    section(
      "Surfaces",
      "Tonal nesting, as Material 3's surface containers, with concentric corners: bordered, then borderless.",
      element("div", css.row, nested("bordered"), nested("borderless")),
    ),
    section(
      "Shadows",
      "Layered smooth shadows; in dark mode a top-edge highlight carries elevation.",
      element("div", css.row, ...shadows),
    ),
    section(
      "Nested radius",
      "Left: concentric, the inner radius is the outer one less the padding. Right: the same radius inside, which bulges.",
      element(
        "div",
        css.row,
        element("div", css.radiusOuter, element("div", css.radiusInner, "concentric")),
        element("div", css.radiusOuter, element("div", css.radiusNaive, "same radius")),
      ),
    ),
    section("Spacing", "A 4px grid, scaled by density.", ...spacing),
    section("Type", "The UI type scale.", ...type),
  ],
  workbench: [
    section(
      "Workbench",
      "@membrillo/workbench: menu bar, dock, floating windows, command palette (⌘⇧P). Drag tabs to split or float them. It follows the page's theme until you pick one from its own menu.",
      workbenchFrame,
    ),
  ],
};
type PageName = keyof typeof pages;

/** One tab a page; the open one is kept in the URL's hash, so a reload stays on it. */
const tabList = element("div", css.choice);
tabList.setAttribute("role", "tablist");
tabList.setAttribute("aria-label", "Showcase");
const panels = Object.entries(pages).map(([name, sections]) => {
  const panel = element("div", css.tabPanel, ...sections);
  panel.id = `page-${name.replace(" ", "-")}`;
  panel.setAttribute("role", "tabpanel");
  return panel;
});
const tabs = Object.keys(pages).map((name, i) => {
  const tab = element("button", css.option, name[0]!.toUpperCase() + name.slice(1));
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panels[i]!.id);
  tab.addEventListener("click", () => show(name as PageName));
  tab.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length]!;
    next.focus();
    next.click();
  });
  return tab;
});
tabList.append(...tabs);

function show(name: PageName) {
  const at = Object.keys(pages).indexOf(name);
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === at));
    tab.tabIndex = i === at ? 0 : -1;
  });
  panels.forEach((panel, i) => (panel.hidden = i !== at));
  showWorkbench(name === "workbench");
  document.documentElement.toggleAttribute("data-wide", name === "workbench");
  history.replaceState(null, "", `#${name.replace(" ", "-")}`);
}

toolbar.firstElementChild!.after(tabList);

/** The design-system editor: a panel at the side, its edits live on the whole page. */
const editor = element("aside");
editor.setAttribute("aria-label", "Customize the design system");
editor.hidden = true;
mountEditor(editor);
const customize = element("button", `${css.option} ${css.push}`, "Customize");
customize.setAttribute("aria-pressed", "false");
customize.setAttribute("aria-expanded", "false");
customize.addEventListener("click", () => {
  editor.hidden = !editor.hidden;
  customize.setAttribute("aria-pressed", String(!editor.hidden));
  customize.setAttribute("aria-expanded", String(!editor.hidden));
  document.documentElement.toggleAttribute("data-editing", !editor.hidden);
});
toolbar.append(customize);
document.body.append(editor);
sink.append(toolbar, ...panels);
const fromHash = location.hash.slice(1).replace("-", " ");
show(fromHash in pages ? (fromHash as PageName) : "components");
apply();
