import { globalStyle, createVar, style } from "@vanilla-extract/css";
import { focusRing, focusRingReach, forcedFocus } from "./focus.ts";
import { menuItem } from "./menu.css.ts";
import { forcedSelected } from "./states.ts";
import {
  nestedRadius,
  structure as structures,
  structureVars as structure,
  vars,
} from "../theme/index.ts";

/** Where the appearance's structure is tiles: the selector a rule for tiles alone starts from. */
const tiles = structures.tiles;

// The shell: fixed regions around the dock, a CSS grid sized by variables. The appearance's
// structure says how the dock's groups meet: edge to edge with lines between, or as tiles apart on
// a deeper canvas, the bars around them on it too (@membrillo/design's `structureVars`).

export const statusHeight = createVar();

export const shell = style({
  vars: { [statusHeight]: "1.5rem" },
  display: "grid",
  gridTemplateAreas: `"menubar" "toolbar" "main" "status"`,
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateRows: "auto auto minmax(0, 1fr) auto",
  height: "100%",
  minHeight: 0,
  overflow: "hidden",
  color: vars.color.fg,
  background: structure.ground,
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.control,
});

export const menubar = style({
  gridArea: "menubar",
  // Menus, centre, end in a row; what does not fit (a wide centre, on a narrow page) takes
  // the next line, never drawn over the menus.
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: `${vars.space["0.5"]} ${vars.space["2"]}`,
  paddingInline: vars.space["1"],
  // Room above and below for a menu button's focus ring, which the page's top edge would cut;
  // a row high, as a panel's header is.
  paddingBlock: focusRingReach,
  minHeight: vars.size.row,
  background: structure.bar,
  borderBottom: `${vars.border.thin} solid ${structure.rule}`,
});

/** The bar's start: its menus in a row. */
export const menubarStart = style({
  flex: "none",
  display: "flex",
  alignItems: "center",
  gap: vars.space["0.5"],
});

/** The bar's centre: its controls in a row, in the middle of what the menus and the end leave. */
export const menubarCenter = style({
  flex: "1 1 auto",
  minWidth: 0,
  maxWidth: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: vars.space["0.5"],
});

/** The bar's end: what is open, quiet, cut short when tight. */
export const menubarEnd = style({
  marginInlineStart: "auto",
  minWidth: 0,
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  color: vars.color.fgMuted,
  paddingInlineEnd: vars.space["1"],
});

export const toolbarRegion = style({
  gridArea: "toolbar",
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  paddingInline: vars.space["2"],
  paddingBlock: vars.space["1"],
  background: structure.bar,
  borderBottom: `${vars.border.thin} solid ${structure.rule}`,
});

export const main = style({ gridArea: "main", position: "relative", minWidth: 0, minHeight: 0 });

export const statusBar = style({
  gridArea: "status",
  display: "flex",
  alignItems: "center",
  gap: vars.space["3"],
  minHeight: statusHeight,
  paddingInline: vars.space["2"],
  fontSize: vars.font.size.xs,
  color: structure.statusText,
  background: structure.status,
});

export const statusSpacer = style({ flex: "1 1 auto" });

// Windows: a title bar to move by, edges to resize by.

export const windowLayer = style({ position: "absolute", inset: 0, pointerEvents: "none" });

export const window = style({
  position: "absolute",
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  pointerEvents: "auto",
  color: vars.color.fg,
  // Glass: what it floats over shows through, the title bar and the dock inside it clear.
  background: vars.color.glass,
  backdropFilter: vars.backdrop.glass,
  WebkitBackdropFilter: vars.backdrop.glass,
  border: `${vars.border.thin} solid ${vars.color.glassEdge}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.high,
  selectors: { "&[data-maximized]": { inset: 0, borderRadius: 0 } },
});

const windowInner = nestedRadius(vars.radius.lg, "0px", vars.border.thin);

/** A window's bars over its glass: a wash of their surface, so its glass still shows. */
const windowWash = `color-mix(in oklch, ${vars.color.role.raised} 40%, transparent)`;

export const titleBar = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  minHeight: vars.size.control.md,
  paddingInlineStart: vars.space["3"],
  paddingInlineEnd: vars.space["1"],
  fontWeight: vars.font.weight.semibold,
  background: windowWash,
  borderBottom: `${vars.border.thin} solid ${vars.color.glassEdge}`,
  borderRadius: `${windowInner} ${windowInner} 0 0`,
  cursor: "default",
  userSelect: "none",
  touchAction: "none",
  outline: "none",
  selectors: {
    [`${window}[data-maximized] &`]: { borderRadius: 0 },
    "&:focus-visible": { ...focusRing, outlineOffset: "-2px" },
  },
});

export const windowTitle = style({
  flex: "1 1 auto",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/** A flex column, so a tab group inside fills the window. */
export const windowBody = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  flex: "1 1 auto",
  minHeight: 0,
  overflow: "auto",
  // Its overflow clips what it holds to the window's bottom corners, as the title bar fills the top ones.
  borderRadius: `0 0 ${windowInner} ${windowInner}`,
  selectors: { [`${window}[data-maximized] &`]: { borderRadius: 0 } },
});

/** An invisible strip along an edge or corner that resizes its window. */
export const resizeHandle = style({ position: "absolute", touchAction: "none", zIndex: 1 });

export const tray = style({
  position: "absolute",
  insetInlineStart: vars.space["2"],
  insetBlockEnd: vars.space["2"],
  display: "flex",
  gap: vars.space["1"],
  pointerEvents: "auto",
});

// The dock: splits, gutters, tab groups, and what a dragged tab shows.

/** The gap between two panes, where their line is. */
const dockGap = createVar();
/** A strip's thickness: a header's height. */
const dockStrip = createVar();

/** What a split's grid is sized by, for its tracks. */
export const dockTracks = { gap: dockGap, strip: dockStrip } as const;

export const dock = style({
  vars: { [dockGap]: structure.gap, [dockStrip]: vars.size.control.md },
  position: "absolute",
  inset: 0,
  display: "flex",
  minHeight: 0,
  // Tiles stand apart from the shell's edges, the bars' included, as from each other.
  padding: structure.inset,
  selectors: {
    [`${tiles} &`]: { vars: { [dockStrip]: vars.size.row } },
    [`${window} &`]: { vars: { [dockGap]: vars.border.thin }, padding: 0 },
  },
});

/** Out of sight, still mounted: at the end of a slide, where the browser can hold it till then. */
const away = `display ${vars.motion.duration.normal} allow-discrete`;

/** A split: its children and the gaps between them are its tracks (@membrillo/ui's `dock-tracks.ts`). */
export const splitView = style({
  display: "grid",
  flex: "1 1 auto",
  minWidth: 0,
  minHeight: 0,
  overflow: "hidden",
  // A pane folded or maximised slides there; a line dragged follows the pointer.
  transition: `grid-template-columns ${vars.motion.duration.normal} ${vars.motion.easing.standard}, grid-template-rows ${vars.motion.duration.normal} ${vars.motion.easing.standard}, ${away}`,
  selectors: {
    "&[data-collapsed]": { display: "none" },
    [`${dock}:has([role=separator]:active, [data-crossing]:active) &`]: { transition: "none" },
  },
});

export const pane = style({
  display: "flex",
  flex: "1 1 auto",
  minWidth: 0,
  minHeight: 0,
  overflow: "hidden",
  transition: away,
  // Collapsed, it keeps its panels mounted, out of sight.
  selectors: { "&[data-collapsed]": { display: "none" } },
});

/** The root can itself be a sidebar when every other group has closed. */
export const dockRoot = style([pane]);

export const gutter = style({
  position: "relative",
  // Above the panes on both sides, so its grab area is not painted over.
  zIndex: 1,
  // As thick as its track. No line of its own: the shell's tone shows between two groups (the canvas, between tiles).
  background: structure.between,
  touchAction: "none",
  outline: "none",
  selectors: {
    // In a window the groups are clear over its glass: there the line is drawn.
    [`${window} &`]: { background: vars.color.border },
    // A wider grab area than the line it draws.
    "&::after": { content: "", position: "absolute", inset: -3 },
    "&[aria-orientation=vertical]": { cursor: "col-resize" },
    "&[aria-orientation=horizontal]": { cursor: "row-resize" },
    // `:active`: it stays lit while dragged, the pointer off its few pixels. A line (lines, or a
    // window) lights itself; between tiles the gap keeps its tone and a slim line down its
    // middle lights instead (below).
    "&:hover, &:active, &[data-active], &:focus-visible": { background: vars.color.focusRing },
    [`${tiles} &:hover, ${tiles} &:active, ${tiles} &[data-active], ${tiles} &:focus-visible`]: {
      background: structure.between,
    },
    [`${window} &:hover, ${window} &:active, ${window} &[data-active], ${window} &:focus-visible`]:
      { background: vars.color.focusRing },
    // Between tiles: the line lit, a pill short of the tiles' corners, never the whole gap.
    "&::before": { display: "none" },
    [`${tiles} &::before`]: {
      display: "block",
      content: "",
      position: "absolute",
      borderRadius: vars.radius.full,
      background: vars.color.focusRing,
      opacity: 0,
      transition: `opacity ${vars.motion.duration.fast}`,
    },
    // As far from each tile: the gap less a pixel each side, never placed by halves (a half
    // pixel would draw it off the middle).
    "&[aria-orientation=vertical]::before": {
      insetBlock: structure.radius,
      insetInline: "1px",
    },
    "&[aria-orientation=horizontal]::before": {
      insetInline: structure.radius,
      insetBlock: "1px",
    },
    "&:hover::before, &:active::before, &[data-active]::before, &:focus-visible::before": {
      opacity: 1,
    },
    [`${window} &::before`]: { display: "none" },
  },
});

/** Where a line shared by two splits meets the line between them: both move. */
export const crossing = style({
  position: "relative",
  // Over the lines that meet there.
  zIndex: 2,
  cursor: "move",
  touchAction: "none",
  selectors: {
    "&::after": { content: "", position: "absolute", inset: -5, borderRadius: vars.radius.full },
    "&:hover::after, &:active::after": { background: vars.color.focusRing },
  },
});

export const group = style({
  display: "flex",
  flexDirection: "column",
  flex: "1 1 auto",
  minWidth: 0,
  minHeight: 0,
  background: vars.color.role.panel,
  // A tile's corners; what it holds kept inside them. A squircle where the browser draws one.
  borderRadius: structure.radius,
  overflow: "hidden",
  // Under forced colours no surface tells one group from the next: each draws its edge.
  "@media": {
    "(forced-colors: active)": {
      outline: `${vars.border.thin} solid CanvasText`,
      outlineOffset: `calc(-1 * ${vars.border.thin})`,
    },
  },
  "@supports": {
    "(corner-shape: squircle)": {
      borderRadius: structure.squircleRadius,
      // Not yet in csstype's properties.
      ...({ cornerShape: "squircle" } as object),
    },
  },
  // In a window, the window's glass shows through.
  selectors: { [`${window} &`]: { background: "transparent", borderRadius: 0 } },
});

/** How far a tab's pill is from its tile's edges, the same on every side: its corners are drawn round the tile's. */
const pillInset = vars.space["0.5"];

/** A group's header: its tabs, and a button listing them all when they overflow. */
export const groupHeader = style({
  display: "flex",
  alignItems: "stretch",
  minHeight: vars.size.control.md,
  background: structure.header,
  borderBottom: `${vars.border.thin} solid ${structure.rule}`,
  selectors: {
    // In a window: a wash over the glass, the selected tab clear of it.
    [`${window} &`]: { background: windowWash },
    // A tile's header is a row of it, its tabs pills inside.
    [`${tiles} &`]: {
      alignItems: "center",
      minHeight: vars.size.row,
      paddingInline: pillInset,
      // As much above the pills as the line under them takes.
      paddingBlockStart: vars.border.thin,
    },
  },
});

export const tabStrip = style({
  display: "flex",
  alignItems: "stretch",
  flex: "1 1 auto",
  minWidth: 0,
  overflowX: "auto",
  overflowY: "hidden",
  scrollbarWidth: "none",
  selectors: {
    // As tall as the header, so the room round a pill is in it.
    [`${tiles} &`]: { alignItems: "center", alignSelf: "stretch", gap: vars.space["0.5"] },
  },
});

/** A sidebar's group: its rail lists the panels, so the strip does not; an empty header takes no row. */
globalStyle(`${groupHeader}[data-railed] ${tabStrip}`, { display: "none" });
globalStyle(`${groupHeader}[data-railed]`, { justifyContent: "flex-end" });

/** A railed group's header: the panel shown named at its start, its actions at its end. */
export const railedTitle = style({
  marginInlineEnd: "auto",
  paddingInline: vars.space["2"],
  paddingBlock: vars.space["1"],
  fontWeight: vars.font.weight.medium,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});
globalStyle(`${groupHeader}[data-railed="bare"]`, { display: "none" });

/** Composed content shares the row, while the dock tabs keep their own navigation. */
globalStyle(`${groupHeader}[data-composed] ${tabStrip}`, { flex: "0 1 auto", maxWidth: "40%" });

export const headerSlot = style({
  display: "flex",
  flex: "1 1 0",
  minWidth: 0,
  selectors: { "&[hidden]": { display: "none" } },
});

export const headerContent = style({ display: "flex", flex: "1 1 auto", minWidth: 0 });
globalStyle(`${headerContent} > *`, { flex: "1 1 auto", minWidth: 0 });
globalStyle(`${headerContent} [role="tablist"]`, { borderBottom: 0, alignItems: "stretch" });
globalStyle(`${headerContent} [role="tab"]`, { marginBottom: 0 });

/** The active panel's own buttons, after the tabs and before the overflow button. */
export const panelActions = style({
  display: "flex",
  alignItems: "center",
  flexShrink: 0,
  gap: vars.space["0.5"],
  paddingInline: vars.space["1"],
});

/** A group's fold, before its tabs. */
export const foldButton = style({
  alignSelf: "center",
  flexShrink: 0,
  marginInlineStart: vars.space["1"],
});

export const overflowButton = style({
  alignSelf: "center",
  flexShrink: 0,
  marginInline: vars.space["1"],
});

/** A group's minimise and maximise, at its header's end: always there, quiet until it is pointed at or has focus. */
const sizeButton = style({
  alignSelf: "center",
  flexShrink: 0,
  marginInline: vars.space["1"],
  color: vars.color.fgSubtle,
  selectors: {
    [`${groupHeader}:hover &, ${groupHeader}:focus-within &, &[data-maximized]`]: {
      color: vars.color.fg,
    },
  },
});
export const minimizeButton = style([sizeButton]);
export const maximizeButton = style([sizeButton]);
globalStyle(`${minimizeButton} + ${maximizeButton}`, { marginInlineStart: 0 });

/** The maximise's two arrows, drawn on a diagonal: turned an eighth, they go up and down, or across. */
export const maximizeArrows = style({
  display: "grid",
  transition: `rotate ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
  selectors: {
    "&[data-extent=column]": { rotate: "-45deg" },
    "&[data-extent=row]": { rotate: "45deg" },
  },
});

// A strip: a folded group is its header alone, opened by a press anywhere on it.
const strip = `${group}[data-strip]`;
globalStyle(`${strip} > ${groupHeader}`, {
  flex: "1 1 auto",
  paddingBlock: 0,
  borderBottom: 0,
  cursor: "pointer",
});
globalStyle(`${strip} > ${groupHeader}:hover`, { background: vars.color.state.hover });
// In a row it is upright, its titles read from top to bottom.
globalStyle(`${group}[data-strip="row"] > ${groupHeader}`, {
  writingMode: "vertical-rl",
  minHeight: 0,
});
globalStyle(`${group}[data-strip="row"] ${tabStrip}`, {
  minWidth: "auto",
  minHeight: 0,
  overflow: "hidden",
});
globalStyle(`${strip} ${headerSlot}`, { display: "none" });

/** A floating window's dock: it fills the window's body. */
export const area = style({
  vars: { [dockGap]: vars.border.thin },
  position: "relative",
  display: "flex",
  flex: "1 1 auto",
  minWidth: 0,
  minHeight: 0,
});

/** A state's tint over the header's own tone, as one opaque fill. */
const over = (tint: string) => `linear-gradient(${tint}, ${tint}), ${structure.header}`;

export const dockTab = style([
  // A selection drawn as a background, kept under forced colours.
  forcedSelected("&[data-selected]"),
  {
    display: "flex",
    alignItems: "center",
    gap: vars.space["1"],
    paddingInlineStart: vars.space["3"],
    paddingInlineEnd: vars.space["1"],
    color: vars.color.fgMuted,
    whiteSpace: "nowrap",
    borderInlineEnd: `${vars.border.thin} solid ${structure.rule}`,
    outline: "none",
    cursor: "default",
    userSelect: "none",
    selectors: {
      // Without a close button after its label, the label's own room on its end too.
      "&:not([data-closable])": { paddingInlineEnd: vars.space["3"] },
      "&[data-hovered]": { color: vars.color.fg, background: vars.color.state.hover },
      "&[data-selected]": { color: vars.color.fg, background: vars.color.role.panel },
      [`${window} &[data-selected]`]: { background: "transparent" },
      // The focused group's tab: a bar along its top, drawn inside it. A transparent top border
      // instead would cut the corner of the end border it meets, where borders are thick.
      [`${group}[data-focus-within] &[data-selected]`]: {
        boxShadow: `inset 0 ${vars.border.thick} 0 0 ${vars.color.intent.accent.solid}`,
      },
      "&[data-focus-visible]": { ...focusRing, outlineOffset: "-2px" },
      // Tiles: a tab is a pill, no line after it; the selected one filled, a step brighter in the
      // group that has focus (no bar along its top).
      [`${tiles} &`]: {
        blockSize: `calc(${vars.size.row} - 2 * ${pillInset})`,
        paddingInline: vars.space["2"],
        borderInlineEnd: 0,
        borderRadius: nestedRadius(structure.radius, pillInset),
        // Its close button floats over its end (below), so a pill is as wide as its label.
        position: "relative",
        isolation: "isolate",
      },
      // Pressed in the room round it too: a target as tall as the header.
      [`${tiles} &::after`]: {
        content: "",
        position: "absolute",
        insetInline: 0,
        insetBlock: `calc(-1 * ${pillInset})`,
        // Under its label and its close button, which take their own presses.
        zIndex: -1,
      },
      // A pill's fill is opaque (a tint over the header's own tone): its close button, floating
      // over its end, takes it as its backing.
      [`${tiles} &[data-hovered]`]: { background: over(vars.color.state.hover) },
      [`${tiles} &[data-selected]`]: { background: over(vars.color.state.pressed) },
      [`${tiles} ${group}[data-focus-within] &[data-selected]`]: {
        background: vars.color.role.raised,
        boxShadow: "none",
      },
      // A tile's only tab is its title, not a choice: no pill, its text on the tile's own margin,
      // in line with what is under it; muted until its group has focus.
      [`${tiles} &:only-child, ${tiles} ${group}[data-focus-within] &[data-selected]:only-child`]: {
        paddingInlineStart: vars.space["1.5"],
        background: structure.header,
        fontWeight: vars.font.weight.semibold,
      },
      [`${tiles} &[data-selected]:only-child`]: { color: vars.color.fgMuted },
      [`${tiles} ${group}[data-focus-within] &[data-selected]:only-child`]: {
        color: vars.color.fg,
      },
    },
    "@supports": {
      "(corner-shape: squircle)": {
        selectors: {
          [`${tiles} &`]: {
            borderRadius: nestedRadius(structure.squircleRadius, pillInset),
            ...({ cornerShape: "squircle" } as object),
          },
        },
      },
    },
  },
]);

/** The tab's label: what a drag starts from. */
export const dockTabLabel = style({ paddingBlock: vars.space["1"], touchAction: "none" });

export const tabClose = style({
  display: "grid",
  placeItems: "center",
  width: "1.1rem",
  height: "1.1rem",
  borderRadius: vars.radius.sm,
  color: vars.color.fgMuted,
  visibility: "hidden",
  selectors: {
    [`${dockTab}:hover &, ${dockTab}[data-selected] &`]: { visibility: "visible" },
    // Tiles: over the pill's end, on its own background, shown only under the pointer or with
    // the keyboard on its tab: it takes no room, so a pill is its label's width.
    [`${tiles} &`]: {
      position: "absolute",
      insetInlineEnd: vars.space["0.5"],
      insetBlockStart: "50%",
      transform: "translateY(-50%)",
      background: "inherit",
    },
    [`${tiles} ${dockTab}:not(:hover, [data-focus-visible]) &`]: { visibility: "hidden" },
    "&:hover": { background: vars.color.state.hover, color: vars.color.fg },
    [`${tiles} &:hover`]: { background: over(vars.color.state.pressed) },
  },
});

// A dock of panels inside a group (an asset's own panels, in its tab; not `sections`), between tiles: its tiles
// edge to edge with the group's, apart by the gap, their corners rounded a step smaller; a well one
// step under the group's surface, not the canvas, between them.
const nestedRoot = `${tiles} ${group} ${dockRoot}:not([data-sections])`;
globalStyle(nestedRoot, { background: vars.color.role.well });
// The well shows through its gaps, at rest and lit alike (its line lights down the middle).
globalStyle(`${nestedRoot} ${gutter}`, { background: "transparent" });
globalStyle(`${nestedRoot} ${group}`, { borderRadius: vars.radius.md });

// A `sections` dock: the parts of one editor. A header is a quiet heading over its part, on
// the part's own surface; a lone part with nothing in its header has none.
const section = `${group}[data-sections] > ${groupHeader}`;
globalStyle(section, {
  minHeight: vars.size.control.sm,
  background: "transparent",
  borderBottom: 0,
});
// Its tabs are headings, not pills: their text keeps the tile's margin.
globalStyle(`${tiles} ${section}`, { paddingInline: vars.space["1"] });
globalStyle(`${section}[data-bare]`, { display: "none" });
globalStyle(`${section}[data-folds]`, { cursor: "pointer" });
globalStyle(`${section}[data-folds] ${dockTab}`, { cursor: "pointer" });
globalStyle(`${section} ${dockTab}`, {
  paddingInline: vars.space["2"],
  borderInlineEnd: 0,
  color: vars.color.fgSubtle,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  letterSpacing: vars.font.letterSpacing.wide,
  textTransform: "uppercase",
});
globalStyle(`${section} ${dockTab}[data-selected]`, {
  color: vars.color.fgMuted,
  background: "transparent",
  boxShadow: "none",
});
globalStyle(`${section} ${dockTab}[data-hovered]`, {
  color: vars.color.fg,
  background: "transparent",
});
globalStyle(`${section} ${foldButton}`, { marginInlineStart: vars.space["0.5"] });

export const groupBody = style({
  position: "relative",
  flex: "1 1 auto",
  minHeight: 0,
  transition: away,
  // Folded, its panels stay mounted, out of sight.
  selectors: { [`${group}[data-folded] > &`]: { display: "none" } },
});

/** Every panel stays mounted; the hidden ones keep their state. */
export const panelBody = style({
  position: "absolute",
  inset: 0,
  overflow: "auto",
  outline: "none",
  selectors: { "&[inert]": { display: "none" } },
});

// A panel that pauses out of sight is emptied as it goes: its scroller goes with it, at once, where
// one left empty for the slide would forget how far it had scrolled.
globalStyle(
  `:is(${splitView}, ${pane})[data-collapsed] ${panelBody}[data-pauses], ${group}[data-folded] ${panelBody}[data-pauses]`,
  { display: "none" },
);

// An accordion's part (a `sections` dock's column): its panel in the flow, so the part is
// as tall as its content; squeezed, its body scrolls.
globalStyle(`${group}[data-accordion] > ${groupBody}`, { overflow: "auto" });
globalStyle(`${group}[data-accordion] > ${groupBody} > ${panelBody}`, {
  position: "static",
  overflow: "visible",
});

export const dropZone = style({
  position: "absolute",
  zIndex: vars.zIndex.overlay,
  pointerEvents: "none",
  background: vars.color.selection,
  border: `${vars.border.thick} solid ${vars.color.focusRing}`,
  borderRadius: vars.radius.md,
  transition: `all ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
  // Docking along an area's whole edge: a stronger fill, square to the edge.
  selectors: { "&[data-edge]": { background: vars.color.focusRing, opacity: 0.35 } },
});

export const dragGhost = style({
  position: "fixed",
  zIndex: vars.zIndex.tooltip,
  pointerEvents: "none",
  paddingBlock: vars.space["1"],
  paddingInline: vars.space["2"],
  color: vars.color.fg,
  background: vars.color.glass,
  backdropFilter: vars.backdrop.glass,
  WebkitBackdropFilter: vars.backdrop.glass,
  border: `${vars.border.thin} solid ${vars.color.focusRing}`,
  borderRadius: vars.radius.md,
  boxShadow: vars.shadow.medium,
  fontSize: vars.font.size.control,
});

// The command palette.

export const palette = style({ width: "min(36rem, 100%)", alignSelf: "start", marginTop: "12vh" });

export const paletteBody = style({
  display: "grid",
  gap: vars.space["1"],
  padding: vars.space["2"],
});

export const paletteList = style({ maxHeight: "50vh", overflow: "auto" });

/** A command's category before its title: muted, and the fill's text colour on a focused item. */
export const paletteCategory = style({
  color: vars.color.fgMuted,
  marginInlineEnd: vars.space["1"],
  selectors: {
    [`${menuItem}[data-focused] &`]: { color: vars.color.intent.accent.onSolid },
  },
});

// The viewport: a world that pans and zooms over a grid, screen-space overlays on top.

export const viewport = style([
  forcedFocus("&:focus-visible"),
  {
    position: "relative",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    outline: "none",
    touchAction: "none",
    background: vars.color.role.well,
    // Minor lines, then every fifth one stronger.
    backgroundImage: [
      `linear-gradient(${vars.color.border} 1px, transparent 1px)`,
      `linear-gradient(90deg, ${vars.color.border} 1px, transparent 1px)`,
      `linear-gradient(${vars.color.borderStrong} 1px, transparent 1px)`,
      `linear-gradient(90deg, ${vars.color.borderStrong} 1px, transparent 1px)`,
    ].join(", "),
    selectors: {
      "&[data-ready-to-pan]": { cursor: "grab" },
      "&[data-panning]": { cursor: "grabbing" },
      "&:focus-visible": { boxShadow: `inset 0 0 0 2px ${vars.color.focusRing}` },
    },
  },
]);

export const viewportWorld = style({
  position: "absolute",
  top: 0,
  left: 0,
  transformOrigin: "0 0",
});

/** Over a surface, for marks at points of it; what is under it is clicked through it. */
export const viewOverlay = style({
  position: "absolute",
  inset: 0,
  overflow: "hidden",
  pointerEvents: "none",
});

/** Someone's pointer: placed by a transform from the overlay's corner, its tip at the point. */
export const cursorMark = style({
  position: "absolute",
  top: 0,
  left: 0,
  display: "flex",
  alignItems: "flex-start",
  // Followed, not jumped to: their pointer comes a few times a second.
  transition: "transform 80ms linear",
  willChange: "transform",
  "@media": { "(prefers-reduced-motion: reduce)": { transition: "none" } },
});

export const cursorName = style({
  marginBlockStart: "14px",
  marginInlineStart: "-2px",
  paddingInline: vars.space["1"],
  borderRadius: vars.radius.sm,
  color: "#fff",
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  lineHeight: 1.5,
  whiteSpace: "nowrap",
  textShadow: "0 0 2px rgb(0 0 0 / 0.6)",
});

export const viewportControls = style({
  position: "absolute",
  insetInlineEnd: vars.space["2"],
  insetBlockEnd: vars.space["2"],
  display: "flex",
  alignItems: "center",
  gap: vars.space["0.5"],
  padding: vars.space["0.5"],
  background: vars.color.glass,
  backdropFilter: vars.backdrop.glass,
  WebkitBackdropFilter: vars.backdrop.glass,
  border: `${vars.border.thin} solid ${vars.color.glassEdge}`,
  borderRadius: vars.radius.md,
  boxShadow: vars.shadow.low,
  fontVariantNumeric: "tabular-nums",
});

/** The projection and floor buttons beside a 3D view's axes gizmo (`ViewGizmoControls`): the host places the row. */
export const viewGizmoControls = style({
  display: "flex",
  alignItems: "center",
  gap: "4px",
});
// Over a view, whatever is drawn in it: a button there has its own opaque ground, not a tint.
globalStyle(`${viewGizmoControls} button:not([data-selected], [aria-pressed="true"])`, {
  background: `linear-gradient(${vars.color.state.hover}, ${vars.color.state.hover}), ${vars.color.role.raised}`,
});

/** Snapping (`SnapControls`): its magnet and the chevron opening its panel, side by side. */
export const snapGroup = style({ display: "inline-flex", alignItems: "center" });

/** The chevron that opens the snapping panel: turned down, muted. */
export const snapChevron = style({
  display: "inline-grid",
  placeItems: "center",
  transform: "rotate(90deg)",
  color: vars.color.fgMuted,
});

/** The panel of the three snappings: a row each, its magnet, its tool, its step. */
export const snapPanel = style({
  display: "grid",
  gap: vars.space["0.5"],
  padding: vars.space["1"],
  outline: "none",
});
export const snapRow = style({
  display: "grid",
  gridTemplateColumns: "28px 4rem 1fr",
  alignItems: "center",
  justifyItems: "start",
  gap: vars.space["1"],
});
export const snapKind = style({ fontSize: vars.font.size.sm, color: vars.color.fg });
/** A step's field: as wide as its widest step and its − +. */
export const snapStep = style({ width: "6.5rem" });
// Its buttons flat until pointed at, pressed in the accent.
globalStyle(`${snapRow} > button`, { background: "transparent", borderColor: "transparent" });
globalStyle(`${snapRow} > button:hover`, { background: vars.color.state.hover });
globalStyle(`${snapRow} > button[aria-pressed="true"]`, {
  background: vars.color.intent.accent.surface,
});

// The inspector: property rows in foldouts.

export const inspector = style({
  // Its fields lay out by its width (field.css.ts: the label above the control when narrow).
  containerType: "inline-size",
  display: "grid",
  alignContent: "start",
  gap: vars.space["1"],
  padding: vars.space["2"],
});

export const inspectorSection = style({ display: "grid", gap: vars.space["1"] });

/** A row the fields do not lay out themselves: a label, then its control. */
export const inspectorRow = style({
  display: "grid",
  gridTemplateColumns: "minmax(5rem, 38%) minmax(0, 1fr)",
  alignItems: "center",
  columnGap: vars.space["2"],
  minHeight: vars.size.control.sm,
  "@container": { "(max-width: 16rem)": { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const inspectorLabel = style({
  color: vars.color.fgMuted,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const inspectorEmpty = style({
  padding: vars.space["2"],
  color: vars.color.fgSubtle,
  fontSize: vars.font.size.sm,
});

/**
 * A sidebar's rail (an `IconRail`), reachable even with the sidebar folded away: here its
 * place in the dock, the rail's own look the recipe's.
 */
export const panelRail = style({
  paddingBlock: vars.space["1"],
  // A line before the sidebar between lines; on the canvas, as far from its tiles as they are apart.
  borderInlineEnd: `${vars.border.thin} solid ${structure.rule}`,
  marginInlineEnd: structure.inset,
  selectors: {
    '&[data-side="right"]': {
      borderInlineEnd: 0,
      marginInlineEnd: 0,
      borderInlineStart: `${vars.border.thin} solid ${structure.rule}`,
      marginInlineStart: structure.inset,
    },
  },
});

/** A panel's item in the rail: square between lines, as the panels are; a tile's rounding in tiles. */
export const panelRailIcon = style({
  selectors: {
    // Within the rail, so it outranks the button's own corners.
    [`${panelRail} &`]: { borderRadius: structure.radius },
    [`${tiles} ${panelRail} &`]: { borderRadius: vars.radius.md },
  },
});

export const panelRailButton = style({
  writingMode: "vertical-rl",
  minWidth: "1.75rem",
  padding: "0.5rem 0.25rem",
  minHeight: "4.5rem",
  borderRadius: 0,
  selectors: {
    '&[aria-expanded="true"]': {
      background: vars.color.role.raised,
      boxShadow: `inset 2px 0 ${vars.color.intent.accent.solid}`,
    },
  },
});
