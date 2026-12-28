import { contrastRatio, lightnessFor } from "./contrast.ts";
import { elevations, layeredShadow } from "./shadows.ts";
import { lightDark, lightnessOf, oklch, ramp, rampColor, type Ramp } from "./palette.ts";

/**
 * Every token of a design system, and how a partial one falls back to stock.
 * Pure data: the vanilla-extract side lives in the `.css.ts` files.
 */

/** The few numbers most colours are derived from. */
export interface Seeds {
  neutralHue: number;
  /** Tint of the greys: 0 is pure grey. */
  neutralChroma: number;
  accentHue: number;
  accentChroma: number;
  dangerHue: number;
  warningHue: number;
  successHue: number;
  infoHue: number;
  /** Chroma of the danger, warning, success and info ramps. */
  intentChroma: number;
  /**
   * How much of their chroma the accent and the intents keep in dark mode, 0 to 1: a colour on
   * a dark ground glows, and reads as loud as a more vivid one on white. 1 is light's ramps
   * read as they are.
   */
  darkChroma: number;
  /** Lightness between two nested surfaces, 0 to 1: the numbered surfaces', until each is a role. */
  surfaceStep: number;
  /**
   * How far apart the four surface roles stand: 1 is the look as designed, under it softer, over
   * it firmer. Whatever it is, the roles stay in their order and text reads on each.
   */
  contrast: number;
  /** Opacity of floating surfaces' glass, 0 to 1: 1 is the opaque overlay. */
  glassOpacity: number;
  /** Opacity of a window that lets what it is over show (`seeThrough`), 0 to 1: 1 is solid. */
  seeThroughOpacity: number;
}

export const stockSeeds: Seeds = {
  neutralHue: 260,
  neutralChroma: 0.012,
  accentHue: 255,
  accentChroma: 0.17,
  dangerHue: 25,
  warningHue: 75,
  successHue: 150,
  infoHue: 230,
  intentChroma: 0.16,
  darkChroma: 0.7,
  surfaceStep: 0.022,
  contrast: 1,
  glassOpacity: 1,
  seeThroughOpacity: 0.87,
};

/** References other tokens are built on: literals in pure code, `var()`s in a theme. */
export interface Refs {
  shadowColor: string;
  edgeHighlight: string;
  densityScale: string;
  /** What every radius is multiplied by: the theme's `corner.scale` where the browser draws `corner-shape`. */
  cornerFit: string;
}

const intentNames = ["accent", "danger", "warning", "success", "info"] as const;
export type Intent = (typeof intentNames)[number];

/**
 * Colours for one intent: a solid fill (white text on it at AA), its text, and a quiet surface. In
 * dark mode the surface is a faint tint, not the ramp's darkest (and most
 * saturated) step.
 */
const intentFrom = (r: Ramp, hue: number, chroma: number, darkChroma: number) => {
  const onSolid = oklch(0.99, 0, 0);
  const along = (lightness: number) => rampColor(hue, chroma, lightness);
  // Dark's own ramp: the same hue with `darkChroma` of its chroma, for what is drawn on dark.
  const alongDark = (lightness: number) => rampColor(hue, chroma, lightness, darkChroma);
  // The fill keeps its text at AA in both modes: the ramp's 600 step (light) and 500 (dark),
  // darkened along the ramp only as far as that takes. Hovered and pressed, a little darker still.
  const light = lightnessFor(onSolid, lightnessOf[600], along, 4.5);
  const dark = lightnessFor(onSolid, lightnessOf[500], alongDark, 4.5);
  const fill = (darker: number) => lightDark(along(light - darker), alongDark(dark - darker));
  return {
    solid: fill(0),
    solidHover: fill(0.04),
    solidActive: fill(0.08),
    onSolid,
    text: lightDark(r[700], alongDark(lightnessOf[300])),
    surface: lightDark(r[50], oklch(0.25, chroma * 0.25, hue)),
    border: lightDark(r[200], alongDark(lightnessOf[800])),
  };
};

/** A surface level's lightness, in light mode and in dark mode. */
const surfaceLightness = (level: number, surfaceStep: number) =>
  [0.99 - level * surfaceStep, 0.18 + level * surfaceStep * 1.3] as const;

/**
 * Tonal surfaces, as Material 3's surface containers: each nesting level a
 * step darker in light mode and a step lighter in dark mode.
 */
function surfacesFrom({ neutralHue, neutralChroma, surfaceStep }: Seeds) {
  const surface = (level: number) => {
    const [light, dark] = surfaceLightness(level, surfaceStep);
    return lightDark(
      oklch(light, neutralChroma, neutralHue),
      oklch(dark, neutralChroma, neutralHue),
    );
  };
  return {
    "0": surface(0),
    "1": surface(1),
    "2": surface(2),
    "3": surface(3),
    "4": surface(4),
    "5": surface(5),
  };
}

export const roleNames = ["canvas", "well", "panel", "raised"] as const;
export type Role = (typeof roleNames)[number];

/** The seed kept where the roles still part and text still reads on each. */
const contrastWithin = (contrast: number) => Math.min(1.5, Math.max(0.6, contrast));

/**
 * Each role's lightness, in light mode and in dark, at a contrast. Light counts down from the
 * raised surface, dark up from the canvas; dark is its own ladder (its canvas off black, its
 * panels a mid-dark grey), not light's mirrored.
 */
export function roleLightness(
  contrast: number,
): Record<Role, readonly [light: number, dark: number]> {
  const by = contrastWithin(contrast);
  return {
    canvas: [0.995 - 0.095 * by, 0.17],
    well: [0.995 - 0.06 * by, 0.17 + 0.035 * by],
    panel: [0.995 - 0.03 * by, 0.17 + 0.075 * by],
    raised: [0.995, 0.17 + 0.12 * by],
  };
}

/**
 * How far apart a person asks things to stand, over the theme's own `contrast` seed: its share.
 * Soft and strong stay inside what the seed is kept to, so text reads at every one.
 */
export const contrastLevels = { soft: 0.7, normal: 1, strong: 1.4 } as const;
export type ContrastLevel = keyof typeof contrastLevels;

/**
 * The quietest text (a placeholder, help read on demand): the ramp's own tone, moved only as far
 * as it must to read at 4.5:1 on the role it is hardest on (light's well, dark's raised). Never on
 * the canvas, where no hint is drawn: the bars' text is secondary.
 */
function hintFrom({ neutralHue, neutralChroma, contrast }: Seeds): string {
  const roles = roleLightness(contrast);
  // A hue as the contrast's reader takes it: a turn back (-30) is the same hue forward.
  const hue = ((neutralHue % 360) + 360) % 360;
  const tone = (lightness: number) => rampColor(hue, neutralChroma, lightness);
  const reads = (from: number, step: number, ground: number) => {
    let lightness = from;
    // A little over the floor, against the role as it is written (`rolesFrom`).
    const role = oklch(ground, neutralChroma, hue);
    while (contrastRatio(tone(lightness), role) < 4.6 && lightness > 0.05 && lightness < 0.98)
      lightness += step;
    return tone(lightness);
  };
  return lightDark(
    reads(lightnessOf[600], -0.004, roles.well[0]),
    reads(lightnessOf[400], 0.004, roles.raised[1]),
  );
}

/**
 * What a region is, not a step of a ladder: the `canvas` under an app's tiles, a `panel` (a tile,
 * a header), a `well` sunk into it (a lane's bed, a field's inside) and what is `raised` on it (a
 * card, a clip, a pad). Sunk is darker and raised lighter in both modes, so depth reads the same
 * way whichever the mode. A state (hovered, pressed) is not one of them: `color.state` over any.
 */
function rolesFrom({ neutralHue, neutralChroma, contrast }: Seeds): Record<Role, string> {
  const lightness = roleLightness(contrast);
  const role = (name: Role) =>
    lightDark(
      oklch(lightness[name][0], neutralChroma, neutralHue),
      oklch(lightness[name][1], neutralChroma, neutralHue),
    );
  return {
    canvas: role("canvas"),
    well: role("well"),
    panel: role("panel"),
    raised: role("raised"),
  };
}

/**
 * The roles of a theme whose numbered surfaces are set outright (an editor theme's, the field
 * guide's): its own colours, so it looks as it did. Its canvas, as tiles drew it: the first
 * surface towards black.
 */
function rolesOfSurfaces(surface: Record<string, string>): Record<Role, string> {
  // Mixed by the browser, not here: a surface set outright is any colour (a hex, a variable).
  const towardsBlack = (share: number) => `color-mix(in oklch, ${surface["0"]}, black ${share}%)`;
  return {
    canvas: `light-dark(${towardsBlack(8)}, ${towardsBlack(38)})`,
    well: surface["0"]!,
    panel: surface["1"]!,
    raised: surface["2"]!,
  };
}

/**
 * Popovers, menus, tooltips, modals and toasts: opaque, and clear of every
 * surface they can float over. White in light mode; in dark mode a step above
 * the highest surface (5) and the raised role, so a menu over a raised panel still stands apart
 * without its shadow (the glyph preset has none).
 */
function overlayFrom({ neutralHue, neutralChroma, surfaceStep, contrast }: Seeds) {
  // Above the raised role too, whatever the two seeds.
  const dark = Math.max(
    surfaceLightness(6, surfaceStep)[1],
    roleLightness(contrast).raised[1] + 0.03,
  );
  return lightDark(oklch(1, 0, 0), oklch(dark, neutralChroma, neutralHue));
}

/**
 * Glass: the overlay at `opacity`, each `oklch()` in it given an alpha. Opaque
 * at 1, so stock's glass is its overlay.
 */
export const glassOf = (overlay: string, opacity: number) =>
  opacity >= 1 ? overlay : overlay.replace(/oklch\(([^)/]*?)\s*\)/g, `oklch($1 / ${opacity})`);

/** The most a shadow is tinted: enough to sit with its surface, never a colour of its own. */
const shadowChroma = 0.015;

/** Spacing is a 4px grid scaled by density. */
const spaceOf = (units: number, scale: string) => `calc(${units * 4}px * ${scale})`;
const sizeOf = (pixels: number, scale: string) => `calc(${pixels}px * ${scale})`;

export function tokensFrom(seeds: Seeds, refs: Refs) {
  const neutral = ramp(seeds.neutralHue, seeds.neutralChroma);
  const hues: Record<Intent, number> = {
    accent: seeds.accentHue,
    danger: seeds.dangerHue,
    warning: seeds.warningHue,
    success: seeds.successHue,
    info: seeds.infoHue,
  };
  const chroma = (intent: Intent) =>
    intent === "accent" ? seeds.accentChroma : seeds.intentChroma;
  // A share, whatever is written: over 1 would leave the screen, under 0 is no colour, and a
  // seed left undefined (or not a number) is stock's.
  const asked = Number.isFinite(seeds.darkChroma) ? seeds.darkChroma : stockSeeds.darkChroma;
  const dark = Math.min(1, Math.max(0, asked));
  const palette = { neutral } as Record<"neutral" | Intent, Ramp>;
  const intent = {} as Record<Intent, ReturnType<typeof intentFrom>>;
  for (const name of intentNames) {
    palette[name] = ramp(hues[name], chroma(name));
    intent[name] = intentFrom(palette[name], hues[name], chroma(name), dark);
  }
  const role = rolesFrom(seeds);
  const scale = refs.densityScale;
  const fit = (radius: string) => fitRadius(radius, refs);
  const raised = (level: keyof typeof elevations) =>
    `inset 0 1px 0 0 ${refs.edgeHighlight}, ${layeredShadow(refs.shadowColor, elevations[level])}`;

  return {
    color: {
      palette,
      intent,
      fg: lightDark(neutral[950], neutral[50]),
      fgMuted: lightDark(neutral[700], neutral[300]),
      /** The hint's tone under its older name: one grey for the quietest text. */
      fgSubtle: hintFrom(seeds),
      /**
       * Text by what it is in a row, not by a grey: `primary` is read first (a name, a value, 7:1
       * on every role), `secondary` qualifies it (a kit's name, a unit, 4.5:1), `hint` is read on
       * demand (a placeholder, help, 4.5:1 on a well, a panel and what is raised). A row has one
       * primary.
       */
      text: {
        primary: lightDark(neutral[950], neutral[50]),
        secondary: lightDark(neutral[700], neutral[300]),
        hint: hintFrom(seeds),
      },
      border: lightDark(neutral[200], neutral[800]),
      borderStrong: lightDark(neutral[300], neutral[700]),
      /**
       * The line between two regions of a page (a bar and what is under it, a tab and the
       * next, a rail and its panel): none in stock, where the surfaces' tones part them.
       * A theme that cannot rely on tone (high contrast) draws it.
       */
      separator: "transparent",
      focusRing: palette.accent[500],
      selection: `color-mix(in oklch, ${palette.accent[500]} 30%, transparent)`,
      surface: surfacesFrom(seeds),
      role,
      /**
       * A state over any surface: a tint of the text's colour, so a hovered row is never the
       * resting tone of the region beside it. Drawn over a role, never in place of one.
       */
      state: {
        hover: `color-mix(in oklch, ${lightDark(neutral[950], neutral[50])} 6%, transparent)`,
        pressed: `color-mix(in oklch, ${lightDark(neutral[950], neutral[50])} 11%, transparent)`,
        /** Held down on a control that is already a fill. */
        held: `color-mix(in oklch, ${lightDark(neutral[950], neutral[50])} 16%, transparent)`,
      },
      overlay: overlayFrom(seeds),
      /**
       * Floating surfaces (menus, popovers, tooltips, dialogs, toasts, a viewport's controls):
       * the overlay at the `glassOpacity` seed, opaque in stock. A translucent glass lets what is
       * behind show through, frosted by `backdrop.glass`.
       */
      glass: glassOf(overlayFrom(seeds), seeds.glassOpacity),
      /**
       * A window that lets a little of what it is over show (`Window`'s `seeThrough`): the panel's
       * tone, or the theme's glass where that lets more through. Drawn by `seeThrough`.
       */
      seeThrough: glassOf(role.panel, Math.min(seeds.seeThroughOpacity, seeds.glassOpacity)),
      /** The edge of a glass surface: stock's border; a liquid one catches the light. */
      glassEdge: lightDark(neutral[200], neutral[800]),
      scrim: oklch(0, 0, 0, 0.45),
      // Tinted towards the background's hue, as Comeau's shadows are, but only faintly: a
      // strongly tinted neutral (a blueprint's, Solarized's) would cast a coloured halo.
      shadow: lightDark(
        oklch(0.5, Math.min(seeds.neutralChroma * 2, shadowChroma), seeds.neutralHue),
        oklch(0.05, Math.min(seeds.neutralChroma, shadowChroma), seeds.neutralHue),
      ),
      edgeHighlight: lightDark("transparent", oklch(1, 0, 0, 0.07)),
    },
    space: {
      "0": "0px",
      px: "1px",
      "0.5": spaceOf(0.5, scale),
      "1": spaceOf(1, scale),
      "1.5": spaceOf(1.5, scale),
      "2": spaceOf(2, scale),
      "3": spaceOf(3, scale),
      "4": spaceOf(4, scale),
      "5": spaceOf(5, scale),
      "6": spaceOf(6, scale),
      "8": spaceOf(8, scale),
      "10": spaceOf(10, scale),
      "12": spaceOf(12, scale),
      "16": spaceOf(16, scale),
    },
    size: {
      control: {
        xs: sizeOf(18, scale),
        sm: sizeOf(22, scale),
        md: sizeOf(26, scale),
        lg: sizeOf(32, scale),
      },
      /**
       * A row of a list or tree, a panel's header, the menu bar: follows density, never under
       * 24 pixels, the target size (WCAG 2.5.8) a row is clicked on.
       */
      row: `max(24px, ${sizeOf(28, scale)})`,
      icon: { sm: "12px", md: "16px", lg: "20px" },
    },
    radius: {
      none: "0px",
      sm: fit("2px"),
      md: fit("4px"),
      lg: fit("8px"),
      xl: fit("12px"),
      full: "9999px",
    },
    /**
     * How every rounded corner is drawn (CSS `corner-shape`, on every element where the browser
     * draws it): `squircle`, `round`, `bevel`, any `superellipse(…)`. `scale` multiplies every
     * radius there (`radius.sm` to `xl`), as a squircle's corner reads smaller than a circle's of
     * the same radius; a theme setting `shape` alone gets 1, or the stock scale for `squircle`.
     * Circles and capsules (`roundCorners`) stay round. Without `corner-shape`, round corners at
     * the radius given.
     */
    corner: { shape: "squircle", scale: "1.5" },
    border: { thin: "1px", thick: "2px" },
    /**
     * How a line icon is drawn: its line's width on the screen (the same at every size), and
     * its ends and corners (`round`, or `butt` and `miter` for a squarer hand).
     */
    icon: { stroke: "1px", cap: "round", join: "round" },
    /**
     * `backdrop-filter`s: behind the glass of floating surfaces. None on a modal's scrim: a
     * filter there would be the modal's backdrop root, and its glass would frost only the scrim.
     */
    backdrop: { glass: "none", seeThrough: "blur(14px) saturate(1.3)" },
    font: {
      family: {
        ui: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        prose: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
      },
      size: {
        /** Text in controls: follows density at half the rate, never under 12px. */
        control: `max(12px, calc(0.8125rem * (0.5 + 0.5 * ${scale})))`,
        xs: "0.6875rem",
        sm: "0.75rem",
        md: "0.8125rem",
        lg: "0.9375rem",
        xl: "1.125rem",
        "2xl": "1.375rem",
        "3xl": "1.75rem",
        "4xl": "2.25rem",
      },
      /** `extralight`: a long list's rows (a library, a tree), read at a glance, never shouting. */
      weight: { extralight: "200", regular: "400", medium: "500", semibold: "600", bold: "700" },
      lineHeight: { tight: "1.2", normal: "1.45", relaxed: "1.65" },
      letterSpacing: { tight: "-0.01em", normal: "0em", wide: "0.04em" },
    },
    shadow: {
      none: "none",
      low: raised("low"),
      medium: raised("medium"),
      high: raised("high"),
      inset: `inset 0 1px 2px 0 color-mix(in oklch, ${refs.shadowColor} 25%, transparent)`,
    },
    zIndex: {
      base: "0",
      raised: "10",
      overlay: "100",
      window: "200",
      popover: "1000",
      menu: "1100",
      tooltip: "1200",
      toast: "1300",
    },
    motion: {
      duration: { fast: "90ms", normal: "160ms", slow: "260ms" },
      easing: {
        standard: "cubic-bezier(0.2, 0, 0, 1)",
        enter: "cubic-bezier(0.05, 0.7, 0.1, 1)",
        exit: "cubic-bezier(0.3, 0, 0.8, 0.15)",
      },
    },
    opacity: { disabled: "0.45", muted: "0.7" },
  };
}

export type Tokens = ReturnType<typeof tokensFrom>;

type DeepPartial<T> = { [K in keyof T]?: T[K] extends string ? string : DeepPartial<T[K]> };

/** A design system: seeds to regenerate colours from, and tokens to set outright. */
export type DesignSystemInput = DeepPartial<Tokens> & { seeds?: Partial<Seeds> };

/** A radius as drawn: times the corner's scale (`Refs.cornerFit`). */
const fitRadius = (radius: string, refs: Refs) =>
  refs.cornerFit === "1" ? radius : `calc(${radius} * ${refs.cornerFit})`;

/** Literal references, for resolving tokens outside a stylesheet. */
export const literalRefs: Refs = {
  shadowColor: "black",
  edgeHighlight: "transparent",
  densityScale: "1",
  cornerFit: "1",
};

type Tree = { [key: string]: string | Tree };

function mergeInto(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(over)) {
    if (value === undefined) continue;
    const current = out[key];
    if (typeof value === "string" || typeof current !== "object") out[key] = value;
    else out[key] = mergeInto(current, value);
  }
  return out;
}

/**
 * The full tokens of a design system: stock seeds overridden by its seeds
 * derive every colour and shadow, then its tokens override those. Whatever
 * it leaves out falls back to stock.
 */
export function resolveTokens(input: DesignSystemInput = {}, refs: Refs = literalRefs): Tokens {
  const { seeds, ...overrides } = input;
  const allSeeds = { ...stockSeeds, ...seeds };
  const derived = tokensFrom(allSeeds, refs);
  const tokens = mergeInto(derived as unknown as Tree, overrides as Tree) as unknown as Tokens;
  // Radii set outright are scaled for the corner's shape as the stock ones; a circle's never.
  for (const [key, radius] of Object.entries(overrides.radius ?? {}))
    if (radius !== undefined && key !== "none" && key !== "full")
      tokens.radius[key as keyof Tokens["radius"]] = fitRadius(radius, refs);
  // A corner shape set alone is drawn at its radius, but a squircle a step larger, as stock.
  if (overrides.corner?.shape !== undefined && overrides.corner.scale === undefined)
    tokens.corner.scale = overrides.corner.shape === "squircle" ? derived.corner.scale : "1";
  // An overlay set outright is the glass's too, unless the glass is set as well.
  if (overrides.color?.overlay !== undefined && overrides.color.glass === undefined)
    tokens.color.glass = glassOf(tokens.color.overlay, allSeeds.glassOpacity);
  // Surfaces set outright are the roles too, unless those are set as well: the theme keeps its look.
  if (overrides.color?.surface !== undefined && overrides.color.role === undefined)
    tokens.color.role = rolesOfSurfaces(tokens.color.surface);
  // See-through is the panel's tone, however the panel was set.
  if (overrides.color?.seeThrough === undefined)
    tokens.color.seeThrough = glassOf(
      tokens.color.role.panel,
      Math.min(allSeeds.seeThroughOpacity, allSeeds.glassOpacity),
    );
  // Text set outright under its older names is the levels too, unless those are set as well.
  const text = overrides.color?.text;
  if (overrides.color?.fg !== undefined && text?.primary === undefined)
    tokens.color.text.primary = tokens.color.fg;
  if (overrides.color?.fgMuted !== undefined && text?.secondary === undefined)
    tokens.color.text.secondary = tokens.color.fgMuted;
  if (overrides.color?.fgSubtle !== undefined && text?.hint === undefined)
    tokens.color.text.hint = tokens.color.fgSubtle;
  else if (
    (overrides.color?.surface !== undefined || overrides.color?.role !== undefined) &&
    text?.hint === undefined
  ) {
    // Surfaces set outright are any colours: no hint is solved against them. The ramp's, as before.
    const neutral = ramp(allSeeds.neutralHue, allSeeds.neutralChroma);
    tokens.color.text.hint = tokens.color.fgSubtle = lightDark(neutral[600], neutral[400]);
  } else if (text?.hint !== undefined && overrides.color?.fgSubtle === undefined)
    tokens.color.fgSubtle = tokens.color.text.hint;
  // So is a border set outright the glass's edge.
  if (overrides.color?.border !== undefined && overrides.color.glassEdge === undefined)
    tokens.color.glassEdge = tokens.color.border;
  return tokens;
}

/**
 * What a contrast level changes of a design system: the roles, what floats over them and the
 * hint that reads on them, at the theme's seed times the level's share. Null for a theme whose
 * surfaces are set outright: its colours are its own, and no level moves them.
 */
export function contrastLevelTokens(
  input: DesignSystemInput,
  level: ContrastLevel,
  refs: Refs = literalRefs,
) {
  if (input.color?.surface !== undefined || input.color?.role !== undefined) return null;
  const seed = input.seeds?.contrast ?? stockSeeds.contrast;
  const { color } = resolveTokens(
    { ...input, seeds: { ...input.seeds, contrast: seed * contrastLevels[level] } },
    refs,
  );
  return {
    role: color.role,
    overlay: color.overlay,
    glass: color.glass,
    // Who asks for strong contrast reads on a solid ground.
    seeThrough: level === "strong" ? color.role.panel : color.seeThrough,
    hint: color.text.hint,
  };
}

export const stockTokens = resolveTokens();
