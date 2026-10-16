/**
 * A split view's panes: each fixed at a size in pixels, or flexible, taking
 * what the fixed ones leave. A collapsible pane collapses when dragged below
 * half its minimum, and remembers its size for when it opens again.
 */

export interface PaneLimits {
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  /** Its size while collapsed; 0 by default, more to keep a strip in sight. */
  collapsedSize?: number;
}

export interface PaneState {
  /** Its size in pixels while open, or null for a flexible pane. */
  size: number | null;
  collapsed: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A pane's size on screen: its collapsed size, its size, or null when flexible. */
export const shownSize = (limits: PaneLimits, state: PaneState): number | null =>
  state.collapsed ? (limits.collapsedSize ?? 0) : state.size;

/**
 * A fixed pane dragged by `delta` pixels from `start`: clamped to its limits,
 * collapsed below half its minimum when it may collapse, and opened again when
 * dragged back past that. A collapsed pane keeps its size to come back to.
 */
export function dragPane(limits: PaneLimits, start: PaneState, delta: number): PaneState {
  if (start.size === null) return start;
  const min = limits.minSize ?? 0;
  // A fixed pane: shown at its size, or its collapsed size.
  const raw = shownSize(limits, start)! + delta;
  if (limits.collapsible && raw < min / 2) return { size: start.size, collapsed: true };
  return { size: clamp(raw, min, limits.maxSize ?? Infinity), collapsed: false };
}

/** Which pane the boundary after pane `index` resizes: the fixed one beside it, if any. */
export function resizedPane(states: readonly PaneState[], index: number): number | null {
  if (states[index]?.size != null) return index;
  if (states[index + 1]?.size != null) return index + 1;
  return null;
}

/**
 * The panes after the boundary after pane `index` moves `delta` pixels from
 * where it was at `start`: the fixed pane before it grows with the move, the
 * one after it shrinks. Between two flexible panes nothing moves.
 */
export function moveBoundary(
  panes: readonly PaneLimits[],
  start: readonly PaneState[],
  index: number,
  delta: number,
): PaneState[] {
  const pane = resizedPane(start, index);
  if (pane === null) return [...start];
  const next = [...start];
  next[pane] = dragPane(panes[pane]!, start[pane]!, pane === index ? delta : -delta);
  return next;
}

/** Collapses or opens a collapsible pane; opening, it is at least its minimum. */
export function toggleCollapsed(
  panes: readonly PaneLimits[],
  states: readonly PaneState[],
  index: number,
): PaneState[] {
  const limits = panes[index];
  const state = states[index];
  if (!limits?.collapsible || !state) return [...states];
  const next = [...states];
  const size = state.size === null ? null : Math.max(state.size, limits.minSize ?? 0);
  next[index] = { size, collapsed: !state.collapsed };
  return next;
}

/** Sets a fixed pane to its minimum or maximum: Home and End on its boundary. */
export function sizeToLimit(
  panes: readonly PaneLimits[],
  states: readonly PaneState[],
  index: number,
  limit: "min" | "max",
): PaneState[] {
  const limits = panes[index];
  const state = states[index];
  if (!limits || state?.size == null) return [...states];
  const size = limit === "min" ? (limits.minSize ?? 0) : (limits.maxSize ?? state.size);
  const next = [...states];
  next[index] = { size, collapsed: false };
  return next;
}
