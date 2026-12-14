import { radiusAround, rampSteps, stockTokens, vars, type Intent } from "@membrillo/design/theme";
import * as css from "../app.css.ts";
import { Example, Page } from "../page.tsx";

/** The theme layer itself: colour, surfaces and corners, elevation, space and type. */

const paletteNames = Object.keys(stockTokens.color.palette) as ("neutral" | Intent)[];
const intents = Object.keys(stockTokens.color.intent) as Intent[];

export function ColourPage() {
  return (
    <Page
      title="Colour"
      lead="Every colour comes from a few seeds: a hue and a chroma per ramp, in OKLCH, each a light and dark pair. Change a seed in Customize and the ramps, surfaces and intents follow."
    >
      <Example
        title="Palette"
        note="Eleven steps per ramp, evenly spaced in lightness."
        layout="column"
      >
        {paletteNames.map((name) => (
          <div key={name} className={css.rampRow}>
            <span className={css.muted}>{name}</span>
            {rampSteps.map((step) => (
              <div
                key={step}
                className={css.swatch}
                title={`${name} ${step}`}
                style={{ background: vars.color.palette[name][step] }}
              />
            ))}
          </div>
        ))}
      </Example>
      <Example
        title="Intents"
        note="Each intent's surface, text, border and solid fill, at AA contrast in both modes."
      >
        {intents.map((name) => {
          const colors = vars.color.intent[name];
          return (
            <div
              key={name}
              className={css.intentChip}
              style={{
                background: colors.surface,
                color: colors.text,
                border: `1px solid ${colors.border}`,
              }}
            >
              <strong>{name}</strong>
              <span
                className={css.solid}
                style={{ background: colors.solid, color: colors.onSolid }}
              >
                solid
              </span>
            </div>
          );
        })}
      </Example>
    </Page>
  );
}

const deepest = 5;

/**
 * Surfaces nested `deepest` levels, each a step up the tonal ramp, with or without borders. Radii are built
 * outwards from the innermost box, so every corner is concentric.
 */
function Nested({ outlined, level = 0 }: { outlined: boolean; level?: number }) {
  const inset = outlined ? [css.ringInset, vars.border.thin] : [css.ringInset];
  return (
    <div
      className={`${css.ring} ${outlined ? css.outlined : ""}`}
      title={`surface ${level}`}
      style={{
        borderRadius: radiusAround(
          vars.radius.md,
          Array.from({ length: deepest - level }, () => inset).flat(),
        ),
        background: vars.color.surface[String(level) as "0"],
      }}
    >
      {level < deepest ? (
        <Nested outlined={outlined} level={level + 1} />
      ) : (
        <div className={css.core}>surface {deepest}</div>
      )}
    </div>
  );
}

export function SurfacesPage() {
  return (
    <Page
      title="Surfaces and corners"
      lead="Panels nest as tonal surfaces, a step lighter each level, and their corners stay concentric however deep they go."
    >
      <Example
        title="Tonal nesting"
        note="Bordered, then borderless: the tone alone tells the levels apart."
      >
        <Nested outlined />
        <Nested outlined={false} />
      </Example>
      <Example
        title="Concentric corners"
        note="Left: the inner radius is the outer one less the padding. Right: the same radius inside, which bulges."
      >
        <div className={css.radiusOuter}>
          <div className={css.radiusInner}>concentric</div>
        </div>
        <div className={css.radiusOuter}>
          <div className={css.radiusNaive}>same radius</div>
        </div>
      </Example>
    </Page>
  );
}

export function ElevationPage() {
  return (
    <Page
      title="Elevation"
      lead="Layered, smooth shadows in three steps. In dark mode, where shadows barely read, a highlight on the top edge carries the elevation."
    >
      <Example
        title="Shadows"
        note="Low for a raised control, medium for a popover, high for a dialog."
      >
        {(["low", "medium", "high"] as const).map((level) => (
          <div key={level} className={css.card} style={{ boxShadow: vars.shadow[level] }}>
            {level}
          </div>
        ))}
      </Example>
    </Page>
  );
}

// Integer-like keys come first in an object: put the scale back in order.
const spaceOrder = (key: string) => (key === "px" ? 0.25 : Number(key));
const spaceKeys = Object.keys(stockTokens.space).toSorted((a, b) => spaceOrder(a) - spaceOrder(b));
const typeKeys = Object.keys(stockTokens.font.size).filter((key) => key !== "control");

export function SpaceAndTypePage() {
  return (
    <Page
      title="Space and type"
      lead="A 4px grid and a type scale for interfaces. Both follow density: compact for a dense editor, comfortable for a settings page."
    >
      <Example
        title="Spacing"
        note="Switch density in the header: every step scales."
        layout="column"
      >
        {spaceKeys.map((key) => (
          <div key={key} className={css.spaceRow}>
            <span className={css.muted}>{key}</span>
            <div className={css.spaceBar} style={{ width: vars.space[key as "1"] }} />
          </div>
        ))}
      </Example>
      <Example title="Type scale" layout="column">
        {typeKeys.map((key) => (
          <div key={key} className={css.typeRow}>
            <span className={css.muted}>{key}</span>
            <span style={{ fontSize: vars.font.size[key as "md"] }}>
              The quick brown fox jumps over the lazy dog
            </span>
          </div>
        ))}
      </Example>
    </Page>
  );
}
