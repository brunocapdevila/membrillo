import { createVar, style } from "@vanilla-extract/css";
import { focusRing } from "membrillo-design/styles";
import { nestedRadius, vars } from "membrillo-design/theme";

// The shell: fixed regions around the dock, a CSS grid sized by variables.

export const activityWidth = createVar();
export const statusHeight = createVar();

export const shell = style({
  vars: { [activityWidth]: "2.75rem", [statusHeight]: "1.5rem" },
  display: "grid",
  gridTemplateAreas: `"menubar menubar" "toolbar toolbar" "activity main" "status status"`,
  gridTemplateColumns: "auto minmax(0, 1fr)",
  gridTemplateRows: "auto auto minmax(0, 1fr) auto",
  height: "100%",
  minHeight: 0,
  overflow: "hidden",
  color: vars.color.fg,
  background: vars.color.surface["0"],
  fontFamily: vars.font.family.ui,
  fontSize: vars.font.size.control,
});

export const menubar = style({
  gridArea: "menubar",
  display: "flex",
  alignItems: "center",
  gap: vars.space["0.5"],
  paddingInline: vars.space["1"],
  minHeight: vars.size.control.md,
  background: vars.color.surface["1"],
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
});

export const toolbarRegion = style({
  gridArea: "toolbar",
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  paddingInline: vars.space["2"],
  paddingBlock: vars.space["1"],
  background: vars.color.surface["1"],
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
});

export const activityBar = style({
  gridArea: "activity",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: vars.space["1"],
  width: activityWidth,
  paddingBlock: vars.space["1"],
  background: vars.color.surface["1"],
  borderRight: `${vars.border.thin} solid ${vars.color.border}`,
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
  color: vars.color.intent.accent.onSolid,
  background: vars.color.intent.accent.solid,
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
  background: vars.color.surface["1"],
  border: `${vars.border.thin} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.high,
  selectors: { "&[data-maximized]": { inset: 0, borderRadius: 0 } },
});

const windowInner = nestedRadius(vars.radius.lg, "0px", vars.border.thin);

export const titleBar = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  minHeight: vars.size.control.md,
  paddingInlineStart: vars.space["3"],
  paddingInlineEnd: vars.space["1"],
  fontWeight: vars.font.weight.semibold,
  background: vars.color.surface["2"],
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
  borderRadius: `${windowInner} ${windowInner} 0 0`,
  cursor: "default",
  userSelect: "none",
  touchAction: "none",
  selectors: { [`${window}[data-maximized] &`]: { borderRadius: 0 } },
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

export const dock = style({ position: "absolute", inset: 0, display: "flex", minHeight: 0 });

export const splitView = style({ display: "flex", flex: "1 1 auto", minWidth: 0, minHeight: 0 });

export const pane = style({ display: "flex", minWidth: 0, minHeight: 0, overflow: "hidden" });

export const gutter = style({
  position: "relative",
  // Above the panes on both sides, so its grab area is not painted over.
  zIndex: 1,
  flex: "0 0 auto",
  background: vars.color.border,
  touchAction: "none",
  outline: "none",
  selectors: {
    // A wider grab area than the line it draws.
    "&::after": { content: "", position: "absolute", inset: -3 },
    "&[aria-orientation=vertical]": { width: vars.border.thin, cursor: "col-resize" },
    "&[aria-orientation=horizontal]": { height: vars.border.thin, cursor: "row-resize" },
    "&:hover, &[data-active], &:focus-visible": { background: vars.color.focusRing },
  },
});

export const group = style({
  display: "flex",
  flexDirection: "column",
  flex: "1 1 auto",
  minWidth: 0,
  minHeight: 0,
  background: vars.color.surface["1"],
});

export const tabStrip = style({
  display: "flex",
  alignItems: "stretch",
  minHeight: vars.size.control.md,
  overflowX: "auto",
  overflowY: "hidden",
  background: vars.color.surface["2"],
  borderBottom: `${vars.border.thin} solid ${vars.color.border}`,
  scrollbarWidth: "none",
});

export const dockTab = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space["1"],
  paddingInlineStart: vars.space["3"],
  paddingInlineEnd: vars.space["1"],
  color: vars.color.fgMuted,
  whiteSpace: "nowrap",
  borderInlineEnd: `${vars.border.thin} solid ${vars.color.border}`,
  borderTop: `${vars.border.thick} solid transparent`,
  outline: "none",
  cursor: "default",
  userSelect: "none",
  selectors: {
    "&[data-hovered]": { color: vars.color.fg, background: vars.color.surface["3"] },
    "&[data-selected]": { color: vars.color.fg, background: vars.color.surface["1"] },
    [`${group}[data-focus-within] &[data-selected]`]: {
      borderTopColor: vars.color.intent.accent.solid,
    },
    "&[data-focus-visible]": { ...focusRing, outlineOffset: "-2px" },
  },
});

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
    "&:hover": { background: vars.color.surface["4"], color: vars.color.fg },
  },
});

export const groupBody = style({ position: "relative", flex: "1 1 auto", minHeight: 0 });

/** Every panel stays mounted; the hidden ones keep their state. */
export const panelBody = style({
  position: "absolute",
  inset: 0,
  overflow: "auto",
  outline: "none",
  selectors: { "&[inert]": { display: "none" } },
});

export const dropZone = style({
  position: "absolute",
  zIndex: vars.zIndex.overlay,
  pointerEvents: "none",
  background: vars.color.selection,
  border: `${vars.border.thick} solid ${vars.color.focusRing}`,
  borderRadius: vars.radius.md,
  transition: `all ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
});

export const dragGhost = style({
  position: "fixed",
  zIndex: vars.zIndex.tooltip,
  pointerEvents: "none",
  paddingBlock: vars.space["1"],
  paddingInline: vars.space["2"],
  color: vars.color.fg,
  background: vars.color.overlay,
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

export const paletteCategory = style({
  color: vars.color.fgSubtle,
  marginInlineEnd: vars.space["1"],
});
