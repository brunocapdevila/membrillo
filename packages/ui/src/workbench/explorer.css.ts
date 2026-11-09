import { globalStyle, style } from "@vanilla-extract/css";
import { focusRing } from "membrillo-design/styles/focus";
import { vars } from "membrillo-design/theme";

// The resource explorer: a top bar, a sidebar of places, the place's entries, a foot.
export const browserColumns = style({ display: "flex", height: "100%", overflowX: "auto" });
export const browserColumn = style({
  flex: "0 0 16rem",
  overflowY: "auto",
  borderInlineEnd: `1px solid ${vars.color.border}`,
});
export const browserColumnRow = style({
  display: "flex",
  position: "relative",
  alignItems: "center",
  gap: vars.space["2"],
  padding: vars.space["2"],
  outline: "none",
  cursor: "default",
  selectors: {
    '&[data-selected="true"]': { background: vars.color.intent.accent.surface },
    '&[data-focused="true"]': { outline: `2px solid ${vars.color.fg}`, outlineOffset: -2 },
  },
});

/** The modal around it: as wide as the explorer, which scrolls inside itself. */
export const explorerModal = style({
  selectors: { "&&": { width: "auto", maxWidth: "100%", overflow: "hidden" } },
});

export const explorer = style({
  display: "grid",
  gridTemplateAreas: `"top top" "side main" "foot foot"`,
  gridTemplateColumns: "11rem minmax(0, 1fr)",
  gridTemplateRows: "auto minmax(0, 1fr) auto",
  width: "min(64rem, 92vw)",
  maxWidth: "100%",
  height: "min(40rem, 82vh)",
  color: vars.color.fg,
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.sm,
  outline: "none",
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
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
});

export const crumbs = style({
  flex: "1 1 8rem",
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  gap: "2px",
  overflow: "hidden",
  whiteSpace: "nowrap",
  "@media": { "(max-width: 40rem)": { flexBasis: "calc(100% - 4rem)" } },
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
export const filter = style({ width: "12rem" });

export const side = style({
  gridArea: "side",
  overflow: "auto",
  padding: vars.space["2"],
  borderRight: `${vars.border.thin} solid ${vars.color.border}`,
  background: vars.color.surface["1"],
  "@media": { "(max-width: 40rem)": { display: "none" } },
});
export const sideHeading = style({
  marginBlock: `${vars.space["2"]} ${vars.space["1"]}`,
  paddingInline: vars.space["2"],
  color: vars.color.fgMuted,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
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
  selectors: {
    ...focused,
    "&:hover": { background: vars.color.surface["2"] },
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
    "&:hover": { background: vars.color.surface["2"] },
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
  gridTemplateColumns: "repeat(auto-fill, minmax(8.5rem, 1fr))",
  gap: vars.space["2"],
});
export const tile = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: vars.space["1"],
  minWidth: 0,
  padding: vars.space["1"],
  borderRadius: vars.radius.md,
  userSelect: "none",
  ...selectable,
});
/** A tile's badges, on its picture's top right corner. */
export const tileBadges = style({
  position: "absolute",
  top: `calc(${vars.space["1"]} + 4px)`,
  right: `calc(${vars.space["1"]} + 4px)`,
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
  background: vars.color.surface["2"],
  color: vars.color.fgMuted,
  fontSize: "2rem",
  objectFit: "cover",
});
export const tileFoot = style({
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "2px",
  minWidth: 0,
});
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
export const listRow = style({ userSelect: "none", ...selectable });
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
export const treeThumb = style([thumb, { width: "1.25rem", flexShrink: 0 }]);

export const tree = style({ display: "flex", flexDirection: "column", gap: "1px" });
/** A tree's row (react-aria's item), and the line inside it, indented by its level. */
export const treeRow = style({
  borderRadius: vars.radius.sm,
  userSelect: "none",
  outline: "none",
  ...selectable,
});
export const treeLine = style({
  position: "relative",
  ...row,
  gap: vars.space["1"],
  background: "none",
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
  borderTop: `${vars.border.thin} solid ${vars.color.border}`,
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
export const preview = style({
  flex: "1 1 40%",
  minWidth: 0,
  overflow: "auto",
  padding: vars.space["4"],
  borderInlineStart: `1px solid ${vars.color.border}`,
  "@media": {
    "(max-width: 40rem)": {
      flex: "0 1 45%",
      borderInlineStart: "none",
      borderBlockStart: `1px solid ${vars.color.border}`,
    },
  },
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

globalStyle(`${body} > ${main}`, { flex: "1 1 60%" });
globalStyle(`${body}[data-view="columns"] > ${main}`, {
  flex: "0 1 auto",
  width: "max-content",
  maxWidth: "65%",
});
globalStyle(`${previewInformation} dt`, { color: vars.color.fgMuted });
globalStyle(`${previewInformation} dd`, { margin: 0, textAlign: "end" });
globalStyle(`${previewGlyph} svg`, { width: "100%", height: "100%" });
globalStyle(`${body} > ${main}`, { "@media": { "(max-width: 40rem)": { minHeight: "8rem" } } });
globalStyle(`${body}[data-view="columns"] > ${main}`, {
  "@media": { "(max-width: 40rem)": { width: "100%", maxWidth: "100%", flex: "1 1 55%" } },
});
