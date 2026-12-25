import { globalStyle, style } from "@vanilla-extract/css";
import { focusRing } from "./focus.ts";
import { structure as structures, structureVars as structure, vars } from "../theme/index.ts";
import { group } from "./workbench.css.ts";
import { roundCorners } from "../theme/radius.ts";

/**
 * The explorer measures itself, not the window: in a dock's side panel it is narrow on a wide
 * screen. Narrow, its bar is the filter and a menu of views, then the path under them.
 */
const narrow = "membrillo-explorer (max-width: 40rem)";

// The resource explorer: a top bar, a sidebar of places, the place's entries, a foot.
export const browserColumns = style({ display: "flex", height: "100%", overflowX: "auto" });
// A column is as wide as what it lists, within reason: a name is cut only when it alone is too long.
export const browserColumn = style({
  flex: "0 0 auto",
  minWidth: "13rem",
  maxWidth: "32rem",
  overflowY: "auto",
  padding: vars.space["1"],
});
export const browserColumnRow = style({
  // Light, an item as every view of the explorer lists it (a long list tires the eye less).
  fontWeight: vars.font.weight.extralight,
  display: "flex",
  position: "relative",
  alignItems: "center",
  gap: vars.space["1"],
  minHeight: "1.5rem",
  paddingInline: vars.space["2"],
  borderRadius: vars.radius.sm,
  outline: "none",
  cursor: "default",
  userSelect: "none",
  selectors: {
    "&:hover": { background: vars.color.state.hover },
    '&[data-selected="true"]': { background: vars.color.intent.accent.surface },
    // The ring is the keyboard's: a click shows what it chose by the row's fill alone.
    '&[data-focus-visible="true"]': { ...focusRing, outlineOffset: "-2px" },
  },
});
/** A folder's mark at the row's end: it opens the next column. */
export const columnChevron = style({ flexShrink: 0, color: vars.color.fgMuted });

/** The modal around it: as wide as the explorer, which scrolls inside itself. */
export const explorerModal = style({
  selectors: { "&&": { width: "auto", maxWidth: "100%", overflow: "hidden" } },
});

export const explorer = style({
  display: "grid",
  gridTemplateAreas: `"top top" "side main" "foot foot"`,
  gridTemplateColumns: "var(--explorer-side-width, 11rem) minmax(0, 1fr)",
  gridTemplateRows: "auto minmax(0, 1fr) auto",
  width: "min(64rem, 92vw)",
  maxWidth: "100%",
  height: "min(40rem, 82vh)",
  color: vars.color.fg,
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.sm,
  outline: "none",
  containerType: "inline-size",
  containerName: "membrillo-explorer",
  "@media": {
    "(max-width: 40rem)": {
      gridTemplateAreas: `"top" "main" "foot"`,
      gridTemplateColumns: "minmax(0, 1fr)",
    },
  },
});

/** Filling its container, a dock panel's body, instead of a dialog's size. */
export const explorerFill = style({
  width: "100%",
  height: "100%",
  minWidth: 0,
  minHeight: 0,
});

/** Without the sidebar of places: the entries take its column. */
export const explorerWithoutPlaces = style({
  gridTemplateAreas: `"top" "main" "foot"`,
  gridTemplateColumns: "minmax(0, 1fr)",
});

/** The bar: in a narrow panel it wraps, so the path keeps its room rather than shrinking to nothing. */
export const top = style({
  gridArea: "top",
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["1"],
  padding: vars.space["2"],
  borderBottom: `${vars.border.thin} solid ${vars.color.separator}`,
  selectors: {
    // In a dialog, the bar is what moves it.
    "[data-explorer-dialog] &": { cursor: "grab", userSelect: "none", touchAction: "none" },
    "[data-explorer-dialog][data-dragging] &": { cursor: "grabbing" },
    // The entries scrolled under it, the bar shows its edge: the rows pass under a line rather
    // than vanish under the filter. Drawn as a background, under the border, so a theme whose
    // separator is a line keeps that line and one with none (stock) gets the border's.
    "[data-entries-scrolled] > &": {
      backgroundImage: `linear-gradient(${vars.color.border}, ${vars.color.border})`,
      backgroundOrigin: "border-box",
      backgroundPosition: "bottom",
      backgroundSize: `100% ${vars.border.thin}`,
      backgroundRepeat: "no-repeat",
    },
  },
  "@container": {
    // Two rows: what the bar's items put first (the filter, the views) then the way back and the
    // path. The break is the bar's own: a line of no height between them, half a gap on each side.
    [narrow]: { rowGap: `calc(${vars.space["1"]} / 2)` },
  },
});
globalStyle(`${top}::before`, {
  "@container": { [narrow]: { content: '""', flexBasis: "100%", order: 0, height: 0 } },
});
// Narrow, the filter and every item after it come first; the way back and the path, next.
globalStyle(`${top} > *`, { "@container": { [narrow]: { order: -1 } } });

/** The arrows and the places menu: no box of their own on a wide bar, the path's row narrow. */
export const navigation = style({
  display: "contents",
  "@container": { [narrow]: { display: "flex", alignItems: "center", order: 1 } },
});
/** The views as a segment, on a wide bar. */
export const viewToggles = style({
  // Doubled, as the menu's: over the group's own display whatever order the sheets load in.
  "@container": { [narrow]: { selectors: { "&&": { display: "none" } } } },
});
/** The views as a menu, on a narrow bar. */
export const viewMenu = style({
  selectors: { "&&": { display: "none" } },
  "@container": { [narrow]: { selectors: { "&&": { display: "inline-flex" } } } },
});
export const viewMenuChevron = style({ display: "inline-flex", transform: "rotate(90deg)" });

/** The kinds' menu after the filter: lit while it keeps some kinds. */
export const kindButton = style({
  selectors: { "&[data-active]": { color: vars.color.intent.accent.text } },
});
/** A kind's count in the kinds' menu, at the item's end. */
export const kindCount = style({
  marginInlineStart: "auto",
  paddingInlineStart: vars.space["3"],
  color: vars.color.fgMuted,
  fontVariantNumeric: "tabular-nums",
});
/**
 * The kinds kept, as chips on a line of their own: under the bar's row when wide, between the
 * filter's row and the path's when narrow.
 */
export const kindChips = style({
  flexBasis: "100%",
  order: 99,
  display: "flex",
  flexWrap: "wrap",
  gap: vars.space["1"],
  "@container": { [narrow]: { order: 0 } },
});
export const kindChip = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space["1"],
  minHeight: "1.375rem",
  paddingInlineStart: vars.space["2"],
  ...roundCorners(vars.radius.full),
  background: vars.color.intent.accent.surface,
  color: vars.color.intent.accent.text,
  fontSize: vars.font.size.xs,
});
export const kindChipIcon = style({ display: "inline-flex" });
globalStyle(`${kindChipIcon} svg`, { width: "0.875rem", height: "0.875rem" });
export const kindChipRemove = style({
  display: "grid",
  placeItems: "center",
  width: "1.375rem",
  height: "1.375rem",
  border: "none",
  padding: 0,
  ...roundCorners(vars.radius.full),
  background: "none",
  color: "inherit",
  cursor: "pointer",
  selectors: {
    "&:hover": { background: vars.color.state.hover },
    "&:focus-visible": { ...focusRing, outlineOffset: "-2px" },
  },
});
globalStyle(`${kindChipRemove} svg`, { width: "0.75rem", height: "0.75rem" });

/**
 * The path takes the bar's first line with the arrows before it, in a narrow panel: what is
 * left (the filter, the views, the actions) shares the next line, not a line each.
 */
export const crumbs = style({
  flex: "1 1 60%",
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  gap: "2px",
  overflow: "hidden",
  whiteSpace: "nowrap",
  "@media": { "(max-width: 40rem)": { flexBasis: "calc(100% - 4rem)" } },
  "@container": { [narrow]: { flex: "1 1 0", order: 1 } },
});
/** A crumb: as wide as its name, giving way only when the path is longer than the bar. */
export const crumb = style({
  display: "flex",
  alignItems: "center",
  gap: "2px",
  flex: "0 1 auto",
  minWidth: 0,
  overflow: "hidden",
});
export const crumbSep = style({ color: vars.color.fgMuted });
export const crumbDrop = style({
  display: "flex",
  borderRadius: vars.radius.sm,
  selectors: {
    '&[data-drop-target="true"]': {
      outline: `2px solid ${vars.color.intent.accent.solid}`,
      outlineOffset: -2,
    },
  },
});
/** Keyboard/screen-reader drag action; whole rows handle pointer dragging, with no grip or spacer. */
export const keyboardDrag = style({
  position: "absolute",
  insetInlineEnd: 0,
  insetBlockStart: 0,
  width: 1,
  height: 1,
  padding: 0,
  border: "none",
  clipPath: "inset(50%)",
  overflow: "hidden",
  whiteSpace: "nowrap",
  selectors: {
    "&::after": { content: "attr(aria-label)" },
    '&[data-focus-visible="true"]': {
      ...focusRing,
      width: "auto",
      height: "auto",
      clipPath: "none",
      paddingInline: vars.space["2"],
      paddingBlock: vars.space["1"],
      background: vars.color.overlay,
      color: vars.color.fg,
      borderRadius: vars.radius.sm,
      zIndex: 1,
    },
  },
});
/** What follows the pointer while a resource is dragged: its icon and name, a count when several go. */
export const dragPreview = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space["2"],
  paddingInline: vars.space["2"],
  paddingBlock: vars.space["1"],
  maxWidth: "16rem",
  background: vars.color.overlay,
  color: vars.color.fg,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.sm,
  fontSize: vars.font.size.sm,
  whiteSpace: "nowrap",
});
export const dragPreviewName = style({ overflow: "hidden", textOverflow: "ellipsis" });
export const dragPreviewCount = style({ color: vars.color.fgMuted });
/** The filter grows into what its line leaves, from a few letters' width to a full field's. */
export const filter = style({
  flex: "1 1 4rem",
  minWidth: "4rem",
  maxWidth: "16rem",
  // Narrow, the whole first row but the views.
  "@container": { [narrow]: { flex: "1 1 0", maxWidth: "none", order: -2 } },
});

export const side = style({
  gridArea: "side",
  overflow: "auto",
  padding: vars.space["2"],
  borderRight: `${vars.border.thin} solid ${vars.color.border}`,
  background: vars.color.role.panel,
  "@media": { "(max-width: 40rem)": { display: "none" } },
});
/** The sidebar's line, in its cell: its right edge, dragged. */
export const sideEdge = style({
  gridArea: "side",
  justifySelf: "end",
  alignSelf: "stretch",
  "@media": { "(max-width: 40rem)": { display: "none" } },
});
export const sideHeading = style({
  marginBlock: `${vars.space["2"]} ${vars.space["1"]}`,
  paddingInline: vars.space["2"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
});

export const sideRule = style({
  marginBlock: vars.space["2"],
  border: 0,
  borderTop: `${vars.border.thin} solid ${vars.color.border}`,
});
export const placeCount = style({
  marginInlineStart: "auto",
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontVariantNumeric: "tabular-nums",
});

const row = {
  display: "flex",
  alignItems: "center",
  gap: vars.space["2"],
  width: "100%",
  minHeight: "1.75rem",
  paddingInline: vars.space["2"],
  border: "none",
  borderRadius: vars.radius.sm,
  background: "none",
  color: "inherit",
  font: "inherit",
  textAlign: "start",
  cursor: "default",
  userSelect: "none",
} as const;

const focused = { "&:focus-visible": { ...focusRing, outlineOffset: "-2px" } } as const;

export const place = style({
  ...row,
  // Light, as the rows of the view beside it (after `font: inherit`, which would reset it).
  fontWeight: vars.font.weight.extralight,
  selectors: {
    ...focused,
    "&:hover": { background: vars.color.state.hover },
    '&[aria-current="true"]': { background: vars.color.intent.accent.surface },
  },
});
export const placeIcon = style({ width: "1rem", textAlign: "center", color: vars.color.fgMuted });

/** A place's glyph in the places menu: in the item's own colour, focused or not. */
export const menuPlaceIcon = style({
  display: "inline-block",
  width: "1rem",
  marginInlineEnd: vars.space["1.5"],
  textAlign: "center",
});

export const main = style({
  gridArea: "main",
  minWidth: 0,
  minHeight: 0,
  overflow: "auto",
  padding: vars.space["2"],
  outline: "none",
});
export const empty = style({
  padding: vars.space["4"],
  color: vars.color.fgMuted,
  textAlign: "center",
});

const selectable = {
  selectors: {
    ...focused,
    "&:hover": { background: vars.color.state.hover },
    '&[aria-selected="true"]': { background: vars.color.intent.accent.surface },
    '&[data-drop-target="true"]': {
      background: vars.color.intent.accent.surface,
      outline: `2px solid ${vars.color.intent.accent.solid}`,
      outlineOffset: -2,
    },
  },
} as const;

export const grid = style({
  display: "grid",
  // Packed: a library holds many, and a tile says little more than a picture and a name.
  gridTemplateColumns: "repeat(auto-fill, minmax(4.5rem, 1fr))",
  gap: 0,
});
export const tile = style({
  // Light, an item as every view of the explorer lists it (a long list tires the eye less).
  fontWeight: vars.font.weight.extralight,
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: vars.space["0.5"],
  minWidth: 0,
  padding: vars.space["0.5"],
  borderRadius: vars.radius.md,
  userSelect: "none",
  ...selectable,
});
/** A tile's badges, on the middle of its picture's top: its star and actions have the corners. */
export const tileBadges = style({
  position: "absolute",
  // From the top, where the picture always is (a tile may draw lines under its name), and in
  // the middle: the star and the actions have the corners.
  top: `calc(${vars.space["0.5"]} + 3px)`,
  left: "50%",
  transform: "translateX(-50%)",
  display: "flex",
  gap: "2px",
  pointerEvents: "none",
});
/** A row's badges, after its name: the picture is too small to cover. */
export const rowBadges = style({
  flexShrink: 0,
  display: "inline-flex",
  gap: "2px",
  marginInlineStart: vars.space["1"],
  verticalAlign: "middle",
});
export const picture = style({
  display: "grid",
  placeItems: "center",
  width: "100%",
  aspectRatio: "3 / 2",
  borderRadius: vars.radius.sm,
  background: vars.color.role.raised,
  color: vars.color.fgMuted,
  fontSize: "1.25rem",
  objectFit: "cover",
});
/** What another carries: a tile on the well's ground, a line at its start, after its carrier. */
export const tileCarried = style({
  background: vars.color.role.well,
  boxShadow: `inset 2px 0 0 ${vars.color.borderStrong}`,
});
/** A carrier's chevron in its tile: at the end of its name's line. */
export const tileUnfold = style({ display: "flex", marginInlineStart: "auto" });
/** The chevron that shows or hides what a resource carries. */
export const unfold = style({
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: "1rem",
  height: "1rem",
  border: "none",
  padding: 0,
  borderRadius: vars.radius.sm,
  background: "none",
  color: vars.color.fgMuted,
  cursor: "pointer",
  selectors: { "&:hover": { background: vars.color.state.hover, color: vars.color.fg } },
});
export const tileFoot = style({
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "2px",
  minWidth: 0,
  fontSize: vars.font.size.xs,
  lineHeight: 1.3,
});
/**
 * What a tile offers (its star, its actions): on its picture's top corners (the star at the start, the actions at the end), no ground under them, out of sight until
 * the tile is pointed at, chosen or holds the focus, so its name keeps the tile's width. A star
 * that is on stays, and a menu that is open; where nothing hovers (a touch screen) they are
 * always there.
 */
export const tileQuiet = style({
  position: "absolute",
  top: `calc(${vars.space["0.5"]} + 1px)`,
  insetInline: `calc(${vars.space["0.5"]} + 1px)`,
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  // A strip over the picture's top that takes no pointer: only its marks do.
  pointerEvents: "none",
  // Hidden, not only clear: a mark out of sight takes no press.
  visibility: "hidden",
  selectors: {
    [`${tile}:hover &, ${tile}:focus-within &, ${tile}[data-selected] &`]: {
      visibility: "visible",
    },
    '&:has([aria-pressed="true"]), &:has([aria-expanded="true"])': { visibility: "visible" },
    "&:empty": { display: "none" },
  },
  "@media": { "(hover: none)": { visibility: "visible" } },
});
globalStyle(`${tileQuiet} > *`, { pointerEvents: "auto" });

export const name = style({
  flex: 1,
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
/** A list row's name and badges: the name gives way, the badges stay. */
export const nameRow = style({ display: "flex", alignItems: "center", minWidth: 0 });
export const muted = style({ color: vars.color.fgMuted, fontSize: vars.font.size.xs });
/**
 * Where a tile found by the filter is: one line, cut at its start, so the folder it is in shows
 * (the line runs right to left; the path inside it, isolated, reads left to right). Its title
 * is the whole path.
 */
export const tileWhere = style({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  direction: "rtl",
  // Its start is the right: a path that fits keeps to the left, under the name.
  textAlign: "end",
});
export const description = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  lineHeight: 1.4,
  whiteSpace: "normal",
  "@media": { "(max-width: 40rem)": { display: "none" } },
});

export const list = style({ width: "100%", borderCollapse: "collapse" });
export const listHead = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  textAlign: "start",
  paddingInline: vars.space["2"],
  paddingBlock: vars.space["1"],
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
});
export const listRow = style({
  userSelect: "none",
  fontWeight: vars.font.weight.extralight,
  ...selectable,
});
/** A kind's heading in a grouped list: a quiet label that folds its rows. */
export const groupRow = style({
  userSelect: "none",
  cursor: "default",
  outline: "none",
  selectors: {
    "&[data-focus-visible]": {
      outline: `${vars.border.thin} solid ${vars.color.focusRing}`,
      outlineOffset: `calc(-1 * ${vars.border.thin})`,
    },
  },
});
export const groupCell = style({
  paddingInline: vars.space["2"],
  paddingBlockStart: vars.space["2"],
  paddingBlockEnd: vars.space["1"],
});
export const groupHeading = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  color: vars.color.fgSubtle,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  letterSpacing: vars.font.letterSpacing.wide,
  textTransform: "uppercase",
  selectors: { [`${groupRow}[data-hovered] &`]: { color: vars.color.fgMuted } },
});
export const groupCount = style({
  fontWeight: vars.font.weight.regular,
  fontVariantNumeric: "tabular-nums",
});
export const cell = style({
  position: "relative",
  paddingInline: vars.space["2"],
  height: "1.75rem",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  maxWidth: "16rem",
});
export const thumb = style({
  // A grid, so an initial or a folder sits in its middle.
  display: "inline-grid",
  placeItems: "center",
  width: "1.75rem",
  height: "1.2rem",
  borderRadius: "2px",
  objectFit: "cover",
  verticalAlign: "middle",
  color: vars.color.fgMuted,
  // A wash of its own text colour: it sits on a row hovered or selected as on a plain one.
  background: "color-mix(in oklch, currentColor 10%, transparent)",
});

/** A folder in a row: its icon alone, without the box a picture or an initial sits in. */
export const thumbBare = style({ background: "transparent" });
// In a tree a type's icon sits bare, like a folder's: a box on every line is a column of boxes.
// A picture, or an initial standing in for one, keeps it.
export const treeThumb = style([
  thumb,
  {
    width: "1.25rem",
    flexShrink: 0,
    selectors: { "&:has(> svg)": { background: "transparent" } },
  },
]);

// Rows touch, so a level's guide runs unbroken down its rows.
export const tree = style({ display: "flex", flexDirection: "column" });
/** A tree's row (react-aria's item), and the line inside it, indented by its level. */
export const treeRow = style({
  // Light, an item as every view of the explorer lists it (a long list tires the eye less).
  fontWeight: vars.font.weight.extralight,
  borderRadius: vars.radius.sm,
  userSelect: "none",
  outline: "none",
  ...selectable,
});
export const treeLine = style({
  position: "relative",
  ...row,
  // Closer than a list's rows: a tree is read down its names, many at once.
  minHeight: `calc(${vars.size.row} - 6px)`,
  gap: vars.space["1"],
  background: "none",
});
/**
 * A level of indent: as wide as a row's picture and placed as one, so its hairline runs down
 * from the folder the row is inside.
 */
export const treeGuide = style({
  alignSelf: "stretch",
  flexShrink: 0,
  width: "1.25rem",
  // The stronger line: a hairline of the border's own tone is lost on a panel.
  backgroundImage: `linear-gradient(${vars.color.borderStrong}, ${vars.color.borderStrong})`,
  backgroundSize: "1px 100%",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
});
/** A folder's picture as the button that folds it: no chevron beside it, a column won. */
export const treeFolderToggle = style({
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  border: "none",
  padding: 0,
  borderRadius: vars.radius.sm,
  background: "none",
  color: "inherit",
  cursor: "pointer",
  selectors: { "&:hover": { background: vars.color.state.hover } },
});
/**
 * A resource's picture as the button that shows what it carries: in the place every row's picture
 * has, no chevron before it. Its line is drawn heavier, and a picture of its own is ringed, so it
 * is told from one that carries nothing.
 */
export const treeCarrier = style([
  treeFolderToggle,
  {
    selectors: {
      "&:not(:has(svg))": { boxShadow: `0 0 0 ${vars.border.thick} ${vars.color.borderStrong}` },
    },
  },
]);
globalStyle(`${treeCarrier} svg`, { strokeWidth: `calc(${vars.icon.stroke} * 2)` });
/** A folder's name: as light as what it holds (its icon says it is a folder). */
export const treeFolderName = style({ fontWeight: vars.font.weight.extralight });
/**
 * A resource's name in a row, and what the app says after it (`detailOf`): the detail grows from
 * nothing into what is left, to its own width at most, so it is cut before a letter of the name
 * is. (Were both to shrink, the name would by a hundredth of a pixel, and show its ellipsis.)
 * A name too long for the row gives way to its badges, its actions and its star, which stay
 * inside it however deep the row is.
 */
export const rowName = style({
  flex: "0 1 auto",
  minWidth: 0,
  marginInlineEnd: "auto",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
export const rowDetail = style({
  flex: "1 1 0",
  minWidth: 0,
  maxWidth: "max-content",
  paddingInlineStart: vars.space["2"],
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  selectors: { "&:empty": { display: "none" } },
});
/**
 * What a row offers (its actions, its star), out of sight until the row is pointed at, chosen or
 * holds the focus: on every line they are two columns of marks. A star that is on stays, and so
 * does a menu that is open. Where nothing hovers (a touch screen) they are always there.
 */
export const rowQuiet = style({
  display: "inline-flex",
  alignItems: "center",
  flexShrink: 0,
  opacity: 0,
  selectors: {
    [`${treeRow}:hover &, ${browserColumnRow}:hover &`]: { opacity: 1 },
    [`${treeRow}[aria-selected="true"] &, ${browserColumnRow}[data-selected="true"] &`]: {
      opacity: 1,
    },
    [`${treeRow}:focus-within &, ${browserColumnRow}:focus-within &`]: { opacity: 1 },
    '&:has([aria-pressed="true"])': { opacity: 1 },
    '&:has([aria-expanded="true"])': { opacity: 1 },
    // An app with no actions for a row leaves no gap for them.
    "&:empty": { display: "none" },
  },
  "@media": { "(hover: none)": { opacity: 1 } },
});
export const twisty = style({
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: "1rem",
  border: "none",
  padding: 0,
  background: "none",
  color: vars.color.fgMuted,
  cursor: "pointer",
});

export const star = style({
  border: "none",
  padding: "0 2px",
  background: "none",
  color: vars.color.fgMuted,
  cursor: "pointer",
  fontSize: vars.font.size.sm,
  selectors: { '&[aria-pressed="true"]': { color: vars.color.intent.accent.text } },
});

export const foot = style({
  gridArea: "foot",
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: vars.space["2"],
  padding: vars.space["2"],
  borderTop: `${vars.border.thin} solid ${vars.color.separator}`,
});
export const footName = style({
  "@media": { "(max-width: 40rem)": { flexBasis: "100%" } },
});

/** Public layout for a visualization beside its selection preview. */
export const body = style({
  gridArea: "main",
  display: "flex",
  minWidth: 0,
  minHeight: 0,
  overflow: "hidden",
  "@media": { "(max-width: 40rem)": { flexDirection: "column" } },
});
// How the body is shared before the preview's edge is dragged: an app may set
// `--explorer-preview-share` on the explorer (40% by default; the list takes the rest).
export const preview = style({
  flex: "1 1 var(--explorer-preview-share, 40%)",
  minWidth: 0,
  overflow: "auto",
  padding: vars.space["4"],
  "@media": {
    "(max-width: 40rem)": {
      flex: "0 1 45%",
      borderBlockStart: `1px solid ${vars.color.border}`,
    },
  },
});
export const previewEdge = style({
  "@media": { "(max-width: 40rem)": { display: "none" } },
});
export const previewMedia = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "10rem",
  height: "clamp(10rem, 27vh, 19rem)",
  marginBottom: vars.space["4"],
});
export const previewPicture = style({
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "contain",
});
export const previewGlyph = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "6rem",
  height: "6rem",
  fontSize: "4rem",
  color: vars.color.fgMuted,
});
export const previewDetails = style({ overflowWrap: "anywhere" });
export const previewName = style({
  margin: 0,
  fontSize: vars.font.size.md,
  fontWeight: vars.font.weight.semibold,
});
export const previewKind = style({ marginBlock: vars.space["1"], color: vars.color.fgMuted });
export const previewInformation = style({
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr)",
  gap: vars.space["2"],
  marginBlock: vars.space["4"],
});

globalStyle(`${body} > ${main}`, {
  flex: "1 1 calc(100% - var(--explorer-preview-share, 40%))",
});
globalStyle(`${body}[data-view="columns"] > ${main}`, {
  flex: "0 1 auto",
  width: "max-content",
  maxWidth: "65%",
});
// Columns with nothing chosen have no preview after them: they take the whole body.
globalStyle(`${body}[data-view="columns"] > ${main}:only-child`, {
  flex: "1 1 auto",
  width: "auto",
  maxWidth: "none",
});
// Its edge dragged, the preview keeps that width and what it is beside takes the rest.
globalStyle(`${body}[data-preview-sized] > ${main}`, {
  "@media": {
    "(min-width: 40.01rem)": { flex: "1 1 0", width: "auto", minWidth: "8rem", maxWidth: "none" },
  },
});
globalStyle(`${body}[data-preview-sized] > ${preview}`, {
  "@media": { "(min-width: 40.01rem)": { flex: "0 1 var(--explorer-preview-width)" } },
});
// While an edge is dragged no frame takes the pointer: its page would get the drag's moves.
globalStyle("html[data-explorer-resizing] iframe", { pointerEvents: "none" });
globalStyle(`${previewInformation} dt`, { color: vars.color.fgMuted });
globalStyle(`${previewInformation} dd`, { margin: 0, textAlign: "end" });
globalStyle(`${previewGlyph} svg`, { width: "100%", height: "100%" });
globalStyle(`${body} > ${main}`, { "@media": { "(max-width: 40rem)": { minHeight: "8rem" } } });
globalStyle(`${body}[data-view="columns"] > ${main}`, {
  "@media": { "(max-width: 40rem)": { width: "100%", maxWidth: "100%", flex: "1 1 55%" } },
});

// Tiles (the appearance's structure): filling a page as its whole shell (the playground's), the
// explorer is the studios' shell in small: its places, entries and preview are tiles apart on the
// canvas, its bars on the canvas with no line under or over them. Inside a dock's group (a studio's
// Library) the group is already the tile, and a dialog's explorer stays as it is.
const tiles = `${structures.tiles} ${explorerFill}:not(${group} ${explorerFill})`;
const panel = {
  background: vars.color.role.panel,
  borderRadius: structure.radius,
  border: 0,
  "@media": {
    // Under forced colours no surface tells one tile from the next: each draws its edge.
    "(forced-colors: active)": {
      outline: `${vars.border.thin} solid CanvasText`,
      outlineOffset: `calc(-1 * ${vars.border.thin})`,
    },
  },
} as const;
globalStyle(tiles, {
  background: structure.ground,
  padding: `0 ${structure.inset} ${structure.inset}`,
  columnGap: structure.gap,
});
globalStyle(`${tiles} ${top}`, { borderBottom: 0, background: "none" });
globalStyle(`${tiles} ${foot}`, {
  borderTop: 0,
  padding: `${vars.space["2"]} ${vars.space["1"]} 0`,
});
globalStyle(`${tiles} ${side}`, panel);
globalStyle(`${tiles} ${main}`, panel);
globalStyle(`${tiles} ${preview}`, panel);
// Stacked in a narrow page, the entries and the preview stand a gap apart too.
globalStyle(`${tiles} ${body}`, { "@media": { "(max-width: 40rem)": { rowGap: structure.gap } } });
// The edges between tiles are the gap itself, lit only when reached for; the places' edge reaches
// out of its cell over the gap, as the preview's fills it.
globalStyle(`${tiles} ${sideEdge}, ${tiles} ${previewEdge}`, { background: "transparent" });
globalStyle(`${tiles} ${previewEdge}[aria-orientation]`, { width: structure.gap });
globalStyle(`${tiles} ${sideEdge}[aria-orientation]`, {
  width: structure.gap,
  marginRight: `calc(-1 * ${structure.gap})`,
});
globalStyle(
  `${tiles} ${sideEdge}:is(:hover, [data-dragging], :focus-visible), ${tiles} ${previewEdge}:is(:hover, [data-dragging], :focus-visible)`,
  { background: vars.color.focusRing },
);

// A tile's star at its picture's top start corner: the actions have the end.
globalStyle(`${tileQuiet} > ${star}`, { marginInlineEnd: "auto" });
