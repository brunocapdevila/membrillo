import { createVar, fallbackVar, globalStyle, style } from "@vanilla-extract/css";
import { vars } from "../theme/contract.css.ts";
import { disabled, focusVisible, forcedSelected, hovered, selected } from "./states.ts";
import { roundCorners } from "../theme/radius.ts";

/**
 * A tree's look, as an object inspector's (@membrillo/ui's `InspectorLook`): `Tree`
 * always says it in data attributes on its root (the defaults outside an app's choices, as an
 * inspector), each rule below keyed on one. `NavigationTree` has none: a plain chevron and indent.
 */
/** The room a mark takes, its gap after it, and what a level indents by: a level's labels line up. */
const markWidth = "1rem";
const step = `calc(${markWidth} + ${vars.space["1"]})`;
const start = vars.space["1"];

/** A disc's size, a node's mark; a leaf's ghost dot is two thirds of it. */
const disc = "0.5625rem";
const ghost = `calc(${disc} * 2 / 3)`;

/** What a hollow disc is filled with, so it cuts its line: its row's background. */
export const treeGround = createVar();

/** Every other row's ground, as Blender's outliner: halfway from the tree's surface to the next. */
const stripe = `color-mix(in oklab, ${vars.color.surface["1"]}, ${vars.color.surface["2"]})`;

/**
 * How many guide lines a row draws, one per level above it, each under that level's marks:
 * threaded, its own level's too (its mark sits on the line its siblings share).
 */
const lines = createVar();

export const tree = style({
  display: "grid",
  alignContent: "start",
  outline: "none",
  fontSize: vars.font.size.control,
  overflow: "auto",
});

/** Selectors under a tree's look: `${under("layout", "flat")} &`. */
const under = (setting: string, value: string) => `${tree}[data-${setting}="${value}"]`;
const marked = `:is(${under("layout", "threaded")}, ${under("layout", "markers")})`;
/** A layout that draws guide lines: every one but flat. */
const lined = `[data-layout]:not([data-layout="flat"])`;
const guided = `${tree}${lined}`;

/** A row's icon in its mark's place (`TreeItem`'s `icon`): the guide line stops short of it. */
export const treeMark = style({
  position: "relative",
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: markWidth,
  height: markWidth,
  padding: 0,
  color: "inherit",
  background: "transparent",
  border: "none",
});
/** Half of what an icon, as tall as the text, takes out of the line it is on: a little more than itself. */
const cut = `calc(0.5em + ${vars.space["0.5"]})`;

/** One row; React Aria sets `--tree-item-level`, so rows indent by depth. */
export const treeItem = style([
  forcedSelected("&[data-selected], &[aria-pressed=true]"),
  {
    display: "flex",
    alignItems: "center",
    gap: vars.space["1"],
    minHeight: vars.size.row,
    // Light, every row a tree has, folders and leaves: a long list tires the eye less; the
    // current one and the sections above it stand out heavier.
    fontWeight: vars.font.weight.extralight,
    paddingInlineStart: `calc(${vars.space["1"]} + (var(--tree-item-level, 1) - 1) * ${vars.space["4"]})`,
    paddingInlineEnd: vars.space["2"],
    borderRadius: vars.radius.sm,
    outline: "none",
    cursor: "default",
    userSelect: "none",
    selectors: {
      // With a look, every row has its mark's room, so a level's labels line up.
      [`${tree}[data-layout] &`]: {
        position: "relative",
        vars: { [lines]: "calc(var(--tree-item-level, 1) - 1)" },
        paddingInlineStart: `calc(${start} + (var(--tree-item-level, 1) - 1) * ${step})`,
      },
      [`${under("layout", "threaded")} &`]: { vars: { [lines]: "var(--tree-item-level, 1)" } },
      // A node's guide line runs down its children's rows under its mark, and threaded, its
      // siblings' marks sit on theirs: each row draws the lines it is under.
      [`${guided} &::before`]: {
        content: '""',
        position: "absolute",
        insetBlock: 0,
        insetInlineStart: `calc(${start} + ${markWidth} / 2 - ${vars.border.thin} / 2)`,
        width: `calc(${lines} * ${step})`,
        backgroundImage: `repeating-linear-gradient(to right, ${vars.color.border} 0 ${vars.border.thin}, transparent ${vars.border.thin} ${step})`,
        pointerEvents: "none",
      },
      // Threaded, an icon is on the last of these lines, which is cut there: no ground painted
      // behind the icon, that would have to match whatever the tree lies on.
      [`${under("layout", "threaded")} &:has(${treeMark})::before`]: {
        maskImage: `linear-gradient(#000, #000), linear-gradient(#000 calc(50% - ${cut}), transparent 0 calc(50% + ${cut}), #000 0)`,
        maskSize: `calc(100% - ${step}) 100%, ${step} 100%`,
        maskPosition: "left, right",
        maskRepeat: "no-repeat",
      },
      // Hover: the lines only while the pointer is over the tree.
      [`${under("guide", "hover")}:not(:hover) &::before`]: { content: "none" },
      // Every other row shown a shade apart, so a row is followed across to its value; below
      // the band roots', the hover's and the selection's.
      [`${tree}[data-layout] &:nth-child(even):not([data-hovered], [data-selected], [data-current])`]:
        { vars: { [treeGround]: stripe }, background: stripe },
      // Roots headed by a band: a top-level node's row a step up the ramp.
      [`${tree}:is([data-roots="band"], [data-roots="box"]) &[data-level="1"][data-has-child-items]:not([data-hovered], [data-selected])`]:
        {
          vars: { [treeGround]: vars.color.surface["2"] },
          background: vars.color.surface["2"],
        },
      [hovered]: {
        vars: { [treeGround]: vars.color.surface["3"] },
        background: vars.color.surface["3"],
      },
      [selected]: {
        vars: { [treeGround]: vars.color.intent.accent.surface },
        background: vars.color.intent.accent.surface,
        color: vars.color.intent.accent.text,
      },
      // A navigation tree's current page, and the sections above it.
      "&[data-current]": {
        background: vars.color.intent.accent.surface,
        color: vars.color.intent.accent.text,
        fontWeight: vars.font.weight.semibold,
      },
      "&[data-current-ancestor]": { fontWeight: vars.font.weight.semibold },
      "&[data-selected][data-focused]": {
        vars: { [treeGround]: vars.color.intent.accent.solid },
        background: vars.color.intent.accent.solid,
        color: vars.color.intent.accent.onSolid,
      },
      [focusVisible]: {
        outline: `${vars.border.thin} solid ${vars.color.focusRing}`,
        outlineOffset: "-1px",
      },
      [disabled]: { opacity: vars.opacity.disabled },
    },
  },
]);

/** The expand chevron: turns when the row is expanded; keeps its space on leaves. */
export const treeChevron = style({
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: "1rem",
  height: "1rem",
  padding: 0,
  color: "inherit",
  background: "transparent",
  border: "none",
  opacity: vars.opacity.muted,
  transition: `transform ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
  selectors: {
    [`${treeItem}[data-expanded] &`]: { transform: "rotate(90deg)" },
    // Over the guide line its row draws, a disc cutting it.
    [`${tree}[data-layout] &`]: { position: "relative", width: markWidth, height: markWidth },
    // A chevron cuts the line it sits on, as a disc does.
    [`${under("node", "chevron")}${lined} ${treeItem}[data-has-child-items] &`]: {
      background: fallbackVar(treeGround, vars.color.surface["1"]),
    },
    // A disc: hollow folded, filled open.
    [`${under("node", "disc")} ${treeItem}[data-has-child-items] &::before`]: {
      content: '""',
      boxSizing: "border-box",
      width: disc,
      height: disc,
      ...roundCorners(vars.radius.full),
      border: `${vars.border.thin} solid currentColor`,
      background: fallbackVar(treeGround, vars.color.surface["1"]),
    },
    [`${under("node", "disc")} ${treeItem}[data-expanded] &::before`]: {
      background: "currentColor",
    },
    // A leaf's mark where marks line up (threaded, markers): a ghost dot in the line's colour, a dash.
    [`${marked}[data-leaf="ghost"] ${treeItem}:not([data-has-child-items]) &::before`]: {
      content: '""',
      width: ghost,
      height: ghost,
      ...roundCorners(vars.radius.full),
      background: vars.color.border,
    },
    [`${marked}[data-leaf="dash"] ${treeItem}:not([data-has-child-items]) &::before`]: {
      content: '""',
      width: disc,
      height: vars.border.thin,
      background: "currentColor",
    },
    // Elbows: a tick to each leaf from the line it is under (threaded, the one through its mark).
    [`${guided}[data-guide="elbow"] ${treeItem}:not([data-has-child-items]) &::before`]: {
      content: '""',
      position: "absolute",
      insetBlockStart: "50%",
      insetInlineStart: `calc(${markWidth} / 2 - ${step})`,
      insetInlineEnd: 0,
      width: "auto",
      height: vars.border.thin,
      borderRadius: 0,
      background: vars.color.border,
    },
    [`${guided}[data-layout="threaded"][data-guide="elbow"] ${treeItem}:not([data-has-child-items]) &::before`]:
      { insetInlineStart: "50%" },
  },
});

// Folded, an icon is drawn heavier: more is under it, as the explorer draws what carries others.
globalStyle(`${treeItem}[data-has-child-items]:not([data-expanded]) ${treeMark} svg`, {
  strokeWidth: `calc(${vars.icon.stroke} * 2)`,
});

/** What a row says at its end (a count, a time): pushed right, muted, its digits aligned. */
export const treeTrailing = style({
  marginInlineStart: "auto",
  paddingInlineStart: vars.space["2"],
  // With the row's own, clear of a scrollbar laid over the tree's edge: macOS draws one over the
  // content, 9 px wide as it scrolls.
  paddingInlineEnd: vars.space["1"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
  selectors: { [`${treeItem}[data-selected] &`]: { color: "inherit" } },
});
