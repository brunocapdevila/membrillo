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
const gap = createVar();
const step = `calc(${markWidth} + ${gap})`;
/** From a row's edge to the first level's marks. */
const start = createVar();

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
  // As wide as it is given, never as its longest name.
  gridTemplateColumns: "minmax(0, 1fr)",
  alignContent: "start",
  outline: "none",
  fontSize: vars.font.size.control,
  overflow: "auto",
  vars: { [gap]: vars.space["1"], [start]: vars.space["1"] },
  selectors: {
    // The whole of a panel's body: rows from edge to edge, the panel's own room kept in them; closer, and deeper a level, as the workbench explorer's beside it.
    "&[data-panel]": {
      fontSize: vars.font.size.sm,
      vars: { [gap]: vars.space["2"], [start]: `calc(${vars.space["3"]} + ${vars.space["2"]})` },
    },
  },
});

/** Selectors under a tree's look: `${under("layout", "flat")} &`. */
const under = (setting: string, value: string) => `${tree}[data-${setting}="${value}"]`;
const marked = `:is(${under("layout", "threaded")}, ${under("layout", "markers")})`;
/** A layout that draws guide lines: every one but flat. */
const lined = `[data-layout]:not([data-layout="flat"])`;
const guided = `${tree}${lined}`;

/** One row; React Aria sets `--tree-item-level`, so rows indent by depth. */
export const treeItem = style([
  forcedSelected("&[data-selected], &[aria-pressed=true]"),
  {
    display: "flex",
    alignItems: "center",
    gap,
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
      [`${tree}[data-panel] &`]: { minHeight: `calc(${vars.size.row} - 6px)`, borderRadius: 0 },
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
      // Hover: the lines only while the pointer is over the tree.
      [`${under("guide", "hover")}:not(:hover) &::before`]: { content: "none" },
      // Every other row shown a shade apart, so a row is followed across to its value; below
      // the band roots', the hover's and the selection's.
      [`${tree}[data-layout] &:nth-child(even):not([data-hovered], [data-selected], [data-current], [data-drop-target])`]:
        { vars: { [treeGround]: stripe }, background: stripe },
      // Roots headed by a band: a top-level node's row a step up the ramp.
      [`${tree}:is([data-roots="band"], [data-roots="box"]) &[data-level="1"][data-has-child-items]:not([data-hovered], [data-selected], [data-drop-target])`]:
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
      // What is dragged would go under this row: said over its hover too.
      "&&&[data-drop-target]": {
        outline: `${vars.border.thick} solid ${vars.color.intent.accent.solid}`,
        outlineOffset: -2,
        vars: { [treeGround]: vars.color.intent.accent.surface },
        background: vars.color.intent.accent.surface,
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

/**
 * A row's icon in its mark's place (`TreeItem`'s `mark`): over the guide line on the row's own
 * ground, a little of it above and below, so the line stops short of the drawing.
 */
export const treeMark = style({
  position: "relative",
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  boxSizing: "content-box",
  width: markWidth,
  height: markWidth,
  padding: 0,
  paddingBlock: vars.space["0.5"],
  color: "inherit",
  background: fallbackVar(treeGround, vars.color.surface["1"]),
  border: "none",
});

/** A row's name: one line, cut short where the tree is narrow, never wrapped over the next rows. */
export const treeName = style({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/** What a row says at its end (a count, a time): pushed right, muted, its digits aligned. */
export const treeTrailing = style({
  marginInlineStart: "auto",
  flexShrink: 0,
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

/**
 * A row's buttons, at its end (`TreeItem`'s `actions`): no room of their own, so the name has the
 * whole row. They show over its end, on the row's own ground, while it is pointed at or the keyboard
 * is on it, and one whose menu is open. One that is on (`data-on`: an eye closed, a padlock shut) stays in sight, and its row's
 * buttons keep their room; so do they while the name is a field, and where nothing hovers.
 */
const attended = ":is(:hover, [data-focus-visible], :has([data-focus-visible]))";
const inLine = {
  position: "relative",
  insetInlineEnd: "auto",
  marginInlineStart: "auto",
} as const;
export const treeActions = style({
  position: "absolute",
  insetBlock: "1px",
  insetInlineEnd: vars.space["2"],
  display: "flex",
  alignItems: "center",
  flexShrink: 0,
  selectors: {
    [`${treeItem}${attended} &`]: {
      background: fallbackVar(treeGround, vars.color.surface["1"]),
    },
    "&:has(button[aria-expanded=true])": {
      background: fallbackVar(treeGround, vars.color.surface["1"]),
    },
    [`${treeItem}:has([data-on], input) &`]: { ...inLine, background: "transparent" },
    // After a count, which takes the room between already.
    [`${treeItem} ${treeTrailing} + &`]: { marginInlineStart: 0 },
  },
  "@media": { "(hover: none)": inLine },
});
globalStyle(`${treeActions} button`, { opacity: 0 });
globalStyle(
  `${treeItem}${attended} ${treeActions} button, ${treeActions} button:is([data-on], [aria-expanded="true"])`,
  { opacity: 1 },
);
globalStyle(`${treeActions} button`, { "@media": { "(hover: none)": { opacity: 1 } } });
// On a selected row, its text's colour: the buttons' own grey is lost on the accent.
globalStyle(`${treeItem}[data-selected] ${treeActions} button`, { color: "inherit" });
globalStyle(`${treeItem}[data-selected] ${treeActions} button[aria-pressed="true"]`, {
  background: "transparent",
});
