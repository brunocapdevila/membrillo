import {
  assignVars,
  createGlobalTheme,
  createTheme,
  globalStyle as anyLayerStyle,
} from "@vanilla-extract/css";
import type { GlobalStyleRule } from "@vanilla-extract/css";
import { vars } from "./contract.css.ts";
import { inThemeLayer, layers } from "./layers.ts";
import { themeRefs } from "./theme-refs.css.ts";
import { contrastLevel, density } from "./modes.css.ts";
import {
  contrastLevelTokens,
  resolveTokens,
  type DesignSystemInput,
  type Tokens,
} from "./tokens.ts";

/**
 * Making a design system: call these from a `.css.ts` file. Whatever the input
 * leaves out falls back to the stock tokens.
 */

/** Every rule of a design system is in the `theme` layer, as its tokens are. */
const globalStyle = (selector: string, rule: Omit<GlobalStyleRule, "@layer">) =>
  anyLayerStyle(selector, inThemeLayer(rule));

/** Motion stops for those who ask for less of it. */
function reduceMotion(selector: string) {
  globalStyle(selector, {
    "@media": {
      "(prefers-reduced-motion: reduce)": {
        vars: assignVars(vars.motion.duration, { fast: "0ms", normal: "0ms", slow: "0ms" }),
      },
    },
  });
}

/**
 * On a touch screen a control is at least 24 pixels each way (WCAG 2.5.8), whatever the density:
 * the control sizes say so, and every control sized by them follows.
 */
function touchTargets(selector: string, controls: Record<"xs" | "sm" | "md" | "lg", string>) {
  globalStyle(selector, {
    "@media": {
      "(pointer: coarse)": {
        vars: assignVars(vars.size.control, {
          xs: `max(24px, ${controls.xs})`,
          sm: `max(24px, ${controls.sm})`,
          md: `max(24px, ${controls.md})`,
          lg: `max(24px, ${controls.lg})`,
        }),
      },
    },
  });
}

/**
 * A density class below the theme's element: the measures density scales are worked out again
 * there, since a variable is worked out where it is set; text keeps its size. Weighing nothing, so a theme on the
 * same element wins.
 */
function nestedDensity(selector: string, { space, size }: Tokens) {
  const classes = Object.values(density).map((name) => `.${name}`);
  const below = `:where(${selector}) :where(${classes.join(", ")})`;
  globalStyle(below, {
    vars: {
      ...assignVars(vars.space, space),
      ...assignVars(vars.size.control, size.control),
      [vars.size.row]: size.row,
    },
  });
  touchTargets(below, size.control);
}

/**
 * What the browser draws itself takes the system's colours: native checkboxes, radios and ranges
 * its accent, scrollbars its quiet border on the surface they cross. Both inherit, so set once.
 */
function nativeColours(selector: string) {
  globalStyle(selector, {
    accentColor: vars.color.intent.accent.solid,
    scrollbarColor: `${vars.color.borderStrong} transparent`,
  });
  // Thin (its width does not inherit), and weighing nothing: a scroller with its own wins.
  globalStyle(`:where(${selector}, ${selector} *)`, { scrollbarWidth: "thin" });
}

/**
 * A person's contrast over the theme's own: with a level's class on the theme's element or
 * above it, the roles, the overlay and the hint are the level's. With none chosen, a system
 * asking for less contrast has soft (asking for more is the appearance's: it wears the
 * high-contrast theme).
 */
function contrastLevels(selector: string, input: DesignSystemInput) {
  const under = (level: "soft" | "strong") => {
    const tokens = contrastLevelTokens(input, level, themeRefs);
    if (!tokens) return null;
    return {
      ...assignVars(vars.color.role, tokens.role),
      [vars.color.overlay]: tokens.overlay,
      [vars.color.glass]: tokens.glass,
      [vars.color.seeThrough]: tokens.seeThrough,
      [vars.color.fgSubtle]: tokens.hint,
      [vars.color.text.hint]: tokens.hint,
    };
  };
  const soft = under("soft");
  const chosen = {
    soft,
    // Who asks for strong contrast reads on a solid ground, whoever set the theme's surfaces.
    strong: { [vars.color.seeThrough]: vars.color.role.panel, ...under("strong") },
  };
  for (const level of ["soft", "strong"] as const) {
    const set = chosen[level];
    if (!set) continue;
    // Weighing what the theme's own rule weighs, and written after it: it wins over its theme,
    // and never over another theme's rule by weight (one with surfaces of its own has no level).
    const on = `:where(.${contrastLevel[level]})`;
    globalStyle(`${selector}${on}, ${on} ${selector}`, { vars: set });
  }
  if (!soft) return;
  const anyLevel = Object.values(contrastLevel)
    .map((name) => `.${name}`)
    .join(", ");
  globalStyle(`${selector}:where(:not(${anyLevel}, :is(${anyLevel}) *))`, {
    "@media": { "(prefers-contrast: less)": { vars: soft } },
  });
}

/** A design system as a class: apply it to any element to theme what is inside. */
export function createDesignSystem(input: DesignSystemInput = {}, debugId?: string): string {
  const tokens = resolveTokens(input, themeRefs);
  const className = createTheme(vars, { "@layer": layers.theme, ...tokens }, debugId);
  reduceMotion(`.${className}`);
  touchTargets(`.${className}`, tokens.size.control);
  nestedDensity(`.${className}`, tokens);
  nativeColours(`.${className}`);
  contrastLevels(`.${className}`, input);
  return className;
}

/**
 * A design system on a global selector, following the operating system's light
 * or dark preference. The default, `:where(:root)`, weighs nothing, so a design
 * system, colour mode or density class on the root still wins.
 */
export function createGlobalDesignSystem(
  input: DesignSystemInput = {},
  selector = ":where(:root)",
) {
  const tokens = resolveTokens(input, themeRefs);
  createGlobalTheme(selector, vars, { "@layer": layers.theme, ...tokens });
  globalStyle(selector, { colorScheme: "light dark" });
  reduceMotion(selector);
  touchTargets(selector, tokens.size.control);
  nestedDensity(selector, tokens);
  nativeColours(selector);
  contrastLevels(selector, input);
}
