import { presets, presetTitles, type PresetName } from "@membrillo/design/presets";
import {
  inlineDesignSystem,
  stockSeeds,
  stockTokens,
  type DesignSystemInput,
  type Seeds,
} from "@membrillo/design/theme";
import { Button, Foldout, Option, Select, Slider, Switch, toasts } from "@membrillo/ui";
import * as css from "./app.css.ts";

/**
 * Edit a design system live: a preset to start from, then its seeds, corners, type and shadows. The result
 * goes on the page's root as inline variables, and copies out as the input to `createDesignSystem`.
 */

export type Base = "stock" | PresetName;

export const bases: Base[] = ["stock", ...(Object.keys(presets) as PresetName[])];

export const baseTitle = (base: Base) => (base === "stock" ? "Stock" : presetTitles[base]);

const fonts = {
  system: stockTokens.font.family.ui,
  mono: stockTokens.font.family.mono,
  serif: 'Charter, "Iowan Old Style", Georgia, serif',
  rounded: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
};
type Font = keyof typeof fonts | "preset";

/** The corner shapes offered, as CSS `corner-shape` writes them. */
const corners = {
  squircle: "Squircle",
  round: "Round",
  "superellipse(4)": "Squarer",
  bevel: "Bevel",
  scoop: "Scoop",
} as const;
type Corners = keyof typeof corners;

export interface Edits {
  base: Base;
  seeds: Seeds;
  /** The medium radius in pixels; the others keep their ratio to it. */
  radius: number;
  /** How corners are drawn: the theme's `corner.shape`. */
  corners: Corners;
  /** A factor on every type size. */
  typeScale: number;
  font: Font;
  shadows: boolean;
}

const presetOf = (base: Base): DesignSystemInput => (base === "stock" ? {} : presets[base]);
const radiiOf = (base: Base) => ({ ...stockTokens.radius, ...presetOf(base).radius });

export const startFrom = (base: Base): Edits => ({
  base,
  seeds: { ...stockSeeds, ...presetOf(base).seeds },
  radius: parseFloat(radiiOf(base).md),
  corners: (presetOf(base).corner?.shape as Corners | undefined) ?? "squircle",
  typeScale: 1,
  font: "preset",
  shadows: true,
});

/** The edits as a design system: the preset, with what was changed on top. */
export function inputOf(edits: Edits): DesignSystemInput {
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
    corner: { shape: edits.corners },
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

export function loadEdits(): Edits {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const stock = startFrom("stock");
      const edits = JSON.parse(saved) as Partial<Edits>;
      // Its seeds over stock's: a seed newer than what was saved has stock's value.
      return { ...stock, ...edits, seeds: { ...stock.seeds, ...edits.seeds } };
    }
  } catch {
    // No storage, or something unreadable in it: start from stock.
  }
  return startFrom("stock");
}

export function saveEdits(edits: Edits) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(edits));
  } catch {
    // The edits still apply; they just do not outlive the page.
  }
}

const applied = new Set<string>();

/** Sets the design system's variables on the root, clearing any it no longer sets. */
export function applyEdits(edits: Edits) {
  const style = document.documentElement.style;
  const next = inlineDesignSystem(inputOf(edits));
  for (const name of applied) if (!(name in next)) style.removeProperty(name);
  applied.clear();
  for (const [name, value] of Object.entries(next)) {
    style.setProperty(name, value);
    applied.add(name);
  }
}

export function ThemeEditor({
  edits,
  onChange,
}: {
  edits: Edits;
  onChange: (edits: Edits) => void;
}) {
  const seed = (key: keyof Seeds, label: string, max: number, step: number) => (
    <Slider
      label={label}
      minValue={0}
      maxValue={max}
      step={step}
      value={edits.seeds[key]}
      onChange={(value) => onChange({ ...edits, seeds: { ...edits.seeds, [key]: value } })}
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
    <div className={css.stack}>
      <div className={css.exampleHead}>
        <h2 className={css.exampleTitle}>Customize</h2>
        <p className={css.note}>Every change is live on the whole page.</p>
      </div>
      <Select
        label="Start from"
        selectedKey={edits.base}
        onSelectionChange={(key) => onChange(startFrom(key as Base))}
      >
        {bases.map((name) => (
          <Option key={name} id={name}>
            {baseTitle(name)}
          </Option>
        ))}
      </Select>
      <Foldout title="Colour" defaultExpanded>
        {seed("accentHue", "Accent hue", 360, 1)}
        {seed("accentChroma", "Accent chroma", 0.3, 0.005)}
        {seed("neutralHue", "Neutral hue", 360, 1)}
        {seed("neutralChroma", "Neutral tint", 0.05, 0.001)}
        {seed("intentChroma", "Intent chroma", 0.3, 0.005)}
        {seed("darkChroma", "Dark chroma", 1, 0.01)}
        {seed("surfaceStep", "Surface step", 0.06, 0.001)}
        {seed("contrast", "Contrast", 1.5, 0.05)}
      </Foldout>
      <Foldout title="Status hues">
        {seed("dangerHue", "Danger", 360, 1)}
        {seed("warningHue", "Warning", 360, 1)}
        {seed("successHue", "Success", 360, 1)}
        {seed("infoHue", "Info", 360, 1)}
      </Foldout>
      <Foldout title="Shape and type" defaultExpanded>
        <Slider
          label="Corner radius (px)"
          minValue={0}
          maxValue={16}
          step={0.5}
          value={edits.radius}
          onChange={(radius) => onChange({ ...edits, radius })}
        />
        <Select
          label="Corners"
          selectedKey={edits.corners}
          onSelectionChange={(key) => onChange({ ...edits, corners: key as Corners })}
        >
          {Object.entries(corners).map(([shape, title]) => (
            <Option key={shape} id={shape}>
              {title}
            </Option>
          ))}
        </Select>
        <Slider
          label="Type scale"
          minValue={0.8}
          maxValue={1.3}
          step={0.01}
          value={edits.typeScale}
          onChange={(typeScale) => onChange({ ...edits, typeScale })}
        />
        <Select
          label="Font"
          selectedKey={edits.font}
          onSelectionChange={(key) => onChange({ ...edits, font: key as Font })}
        >
          <Option id="preset">The preset's</Option>
          <Option id="system">System</Option>
          <Option id="mono">Monospace</Option>
          <Option id="serif">Serif</Option>
          <Option id="rounded">Rounded</Option>
        </Select>
        <Switch isSelected={edits.shadows} onChange={(shadows) => onChange({ ...edits, shadows })}>
          Shadows
        </Switch>
      </Foldout>
      <div className={css.row}>
        <Button intent="primary" size="sm" onPress={copy}>
          Copy as code
        </Button>
        <Button intent="secondary" size="sm" onPress={() => onChange(startFrom(edits.base))}>
          Reset
        </Button>
      </div>
    </div>
  );
}
