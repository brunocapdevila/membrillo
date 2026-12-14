import { presets, presetTitles, type PresetName } from "@membrillo/design/presets";
import { sprinkles } from "@membrillo/design/styles/sprinkles";
import {
  inlineDesignSystem,
  stockSeeds,
  stockTokens,
  type DesignSystemInput,
  type Seeds,
} from "@membrillo/design/theme";
import { Button, Option, Select, Slider, Switch, toasts } from "@membrillo/ui";
import { StrictMode, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import * as css from "./ui.css.ts";

/**
 * Edit a design system live: a preset to start from, then its seeds, corners,
 * type and shadows. The result goes on the page's root as inline variables,
 * and copies out as the input to `createDesignSystem`.
 */

type Base = "stock" | PresetName;

const fonts = {
  system: stockTokens.font.family.ui,
  mono: stockTokens.font.family.mono,
  serif: 'Charter, "Iowan Old Style", Georgia, serif',
  rounded: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
};
type Font = keyof typeof fonts | "preset";

interface Edits {
  base: Base;
  seeds: Seeds;
  /** The medium radius in pixels; the others keep their ratio to it. */
  radius: number;
  /** A factor on every type size. */
  typeScale: number;
  font: Font;
  shadows: boolean;
}

const presetOf = (base: Base): DesignSystemInput => (base === "stock" ? {} : presets[base]);
const radiiOf = (base: Base) => ({ ...stockTokens.radius, ...presetOf(base).radius });

const startFrom = (base: Base): Edits => ({
  base,
  seeds: { ...stockSeeds, ...presetOf(base).seeds },
  radius: parseFloat(radiiOf(base).md),
  typeScale: 1,
  font: "preset",
  shadows: true,
});

/** The edits as a design system: the preset, with what was changed on top. */
function inputOf(edits: Edits): DesignSystemInput {
  const preset = presetOf(edits.base);
  const radii = radiiOf(edits.base);
  // A square preset has no ratios of its own: scale from stock's.
  const ratios = parseFloat(radii.md) > 0 ? radii : stockTokens.radius;
  const md = parseFloat(ratios.md);
  const radius = Object.fromEntries(
    (["sm", "md", "lg", "xl"] as const).map((key) => [
      key,
      `${Math.round((parseFloat(ratios[key]) / md) * edits.radius * 10) / 10}px`,
    ]),
  );
  const sizes = { ...stockTokens.font.size, ...preset.font?.size };
  const family = edits.font === "preset" ? undefined : fonts[edits.font];
  return {
    ...preset,
    seeds: edits.seeds,
    radius: { ...radii, ...radius },
    font: {
      ...preset.font,
      ...(family && { family: { ...preset.font?.family, ui: family, prose: family } }),
      ...(edits.typeScale !== 1 && {
        size: Object.fromEntries(
          Object.entries(sizes).map(([key, size]) => [key, `calc(${size} * ${edits.typeScale})`]),
        ),
      }),
    },
    ...(!edits.shadows && { shadow: { low: "none", medium: "none", high: "none", inset: "none" } }),
  };
}

const storageKey = "membrillo-design-system-edits";

function load(): Edits {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return { ...startFrom("stock"), ...(JSON.parse(saved) as Partial<Edits>) };
  } catch {
    // No storage, or something unreadable in it: start from stock.
  }
  return startFrom("stock");
}

function save(edits: Edits) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(edits));
  } catch {
    // The edits still apply; they just do not outlive the page.
  }
}

const applied = new Set<string>();

/** Sets the design system's variables on the root, clearing any it no longer sets. */
function apply(input: DesignSystemInput) {
  const style = document.documentElement.style;
  const next = inlineDesignSystem(input);
  for (const name of applied) if (!(name in next)) style.removeProperty(name);
  applied.clear();
  for (const [name, value] of Object.entries(next)) {
    style.setProperty(name, value);
    applied.add(name);
  }
}

const stack = sprinkles({ display: "grid", gap: "3" });
const heading = sprinkles({ fontSize: "sm", fontWeight: "semibold", color: "muted" });
const row = sprinkles({ display: "flex", gap: "2", flexWrap: "wrap" });

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={stack}>
      <div className={heading}>{title}</div>
      {children}
    </div>
  );
}

function Editor() {
  const [edits, setEdits] = useState(load);
  useEffect(() => {
    apply(inputOf(edits));
    save(edits);
  }, [edits]);

  const seed = (key: keyof Seeds, label: string, max: number, step: number) => (
    <Slider
      label={label}
      minValue={0}
      maxValue={max}
      step={step}
      value={edits.seeds[key]}
      onChange={(value) => setEdits({ ...edits, seeds: { ...edits.seeds, [key]: value } })}
    />
  );

  const copy = async () => {
    const code = `createDesignSystem(${JSON.stringify(inputOf(edits), null, 2)});\n`;
    try {
      await navigator.clipboard.writeText(code);
      toasts.add(
        { title: "Copied", description: "The design system's input, as code." },
        { timeout: 3000 },
      );
    } catch {
      toasts.add({ title: "Could not copy", description: "The clipboard is not available here." });
    }
  };

  return (
    <div className={stack}>
      <Select
        label="Start from"
        selectedKey={edits.base}
        onSelectionChange={(key) => setEdits(startFrom(key as Base))}
      >
        {(["stock", ...(Object.keys(presets) as PresetName[])] as Base[]).map((name) => (
          <Option key={name} id={name}>
            {name === "stock" ? "Stock" : presetTitles[name]}
          </Option>
        ))}
      </Select>
      <Group title="Colour">
        {seed("accentHue", "Accent hue", 360, 1)}
        {seed("accentChroma", "Accent chroma", 0.3, 0.005)}
        {seed("neutralHue", "Neutral hue", 360, 1)}
        {seed("neutralChroma", "Neutral tint", 0.05, 0.001)}
        {seed("intentChroma", "Intent chroma", 0.3, 0.005)}
        {seed("surfaceStep", "Surface step", 0.06, 0.001)}
      </Group>
      <Group title="Status hues">
        {seed("dangerHue", "Danger", 360, 1)}
        {seed("warningHue", "Warning", 360, 1)}
        {seed("successHue", "Success", 360, 1)}
        {seed("infoHue", "Info", 360, 1)}
      </Group>
      <Group title="Shape and type">
        <Slider
          label="Corner radius (px)"
          minValue={0}
          maxValue={16}
          step={0.5}
          value={edits.radius}
          onChange={(radius) => setEdits({ ...edits, radius })}
        />
        <Slider
          label="Type scale"
          minValue={0.8}
          maxValue={1.3}
          step={0.01}
          value={edits.typeScale}
          onChange={(typeScale) => setEdits({ ...edits, typeScale })}
        />
        <Select
          label="Font"
          selectedKey={edits.font}
          onSelectionChange={(key) => setEdits({ ...edits, font: key as Font })}
        >
          <Option id="preset">The preset's</Option>
          <Option id="system">System</Option>
          <Option id="mono">Monospace</Option>
          <Option id="serif">Serif</Option>
          <Option id="rounded">Rounded</Option>
        </Select>
        <Switch isSelected={edits.shadows} onChange={(shadows) => setEdits({ ...edits, shadows })}>
          Shadows
        </Switch>
      </Group>
      <div className={row}>
        <Button intent="primary" size="sm" onPress={copy}>
          Copy as code
        </Button>
        <Button intent="secondary" size="sm" onPress={() => setEdits(startFrom(edits.base))}>
          Reset
        </Button>
      </div>
    </div>
  );
}

export function mountEditor(container: HTMLElement) {
  container.className = css.editor;
  createRoot(container).render(
    <StrictMode>
      <Editor />
    </StrictMode>,
  );
}
