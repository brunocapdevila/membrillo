/**
 * A rail of icon buttons along an edge, as an editor's activity bar: each item an icon, its
 * name a tooltip. Items stand from the rail's start; `IconRailSpacer` sends what follows to
 * its end, `IconRailSeparator` draws a line between two sets. A toolbar: the arrow keys move
 * along it, Tab leaves it.
 *
 *     <IconRail aria-label="Views">
 *       <IconRailItem label="Library" icon={<LibraryIcon />} pressed={shown} onPress={toggle} />
 *       <IconRailSpacer />
 *       <IconRailItem label="Settings" icon={<SettingsIcon />} onPress={openSettings} />
 *     </IconRail>
 */
import {
  iconRail,
  iconRailItem,
  iconRailSeparator,
  iconRailSpacer,
} from "@membrillo/design/styles/icon-rail";
import { createContext, useContext, type ReactNode } from "react";
import { Toolbar as AriaToolbar, TooltipTrigger, type ToolbarProps } from "react-aria-components";
import { Button, type ButtonProps } from "../actions/button.tsx";
import { withClass } from "../look/class-names.ts";
import { Tooltip } from "../overlays/overlays.tsx";

type Side = "left" | "right" | "top" | "bottom";

/** What a rail tells its items: where their tooltips open, and how soon. */
const RailContext = createContext<{ tooltip: Side; delay: number }>({
  tooltip: "right",
  delay: 150,
});

export interface IconRailProps extends Omit<ToolbarProps, "className" | "orientation"> {
  /** Down an edge (`vertical`, unless given) or across one. */
  orientation?: "vertical" | "horizontal";
  /**
   * The edge it is on: its tooltips open away from it. `left` for a vertical rail and `top` for
   * a horizontal one, unless given.
   */
  side?: Side;
  /** How long the pointer rests on an item before its tooltip, in milliseconds: 150 unless given. */
  tooltipDelay?: number;
  className?: string;
  children?: ReactNode;
}

const away: Record<Side, Side> = { left: "right", right: "left", top: "bottom", bottom: "top" };

export function IconRail({
  orientation = "vertical",
  side = orientation === "vertical" ? "left" : "top",
  tooltipDelay = 150,
  className,
  children,
  ...props
}: IconRailProps) {
  return (
    <AriaToolbar {...props} orientation={orientation} className={withClass(iconRail, className)}>
      <RailContext value={{ tooltip: away[side], delay: tooltipDelay }}>{children}</RailContext>
    </AriaToolbar>
  );
}

export interface IconRailItemProps extends Omit<
  ButtonProps,
  "children" | "iconOnly" | "aria-label" | "aria-pressed" | "aria-expanded"
> {
  /** Its name: its tooltip, and what a screen reader says. */
  label: string;
  /** Its tooltip where that says more than its name (the name and a shortcut, say). */
  tooltip?: ReactNode;
  icon: ReactNode;
  /** A switch that is on or off (drawn filled when on). Left out, the item is a plain button. */
  pressed?: boolean;
  /** An item that shows and hides something of its own, a panel: whether it shows now. */
  expanded?: boolean;
}

/** An item of a rail: an icon button under a tooltip. */
export function IconRailItem({
  label,
  tooltip,
  icon,
  pressed,
  expanded,
  intent = "ghost",
  size = "lg",
  className,
  ...props
}: IconRailItemProps) {
  const rail = useContext(RailContext);
  return (
    <TooltipTrigger delay={rail.delay}>
      <Button
        {...props}
        intent={intent}
        size={size}
        iconOnly
        className={withClass(iconRailItem, className)}
        aria-label={label}
        aria-pressed={pressed}
        aria-expanded={expanded}
      >
        {icon}
      </Button>
      <Tooltip placement={rail.tooltip}>{tooltip ?? label}</Tooltip>
    </TooltipTrigger>
  );
}

/** The room between a rail's start and its end: what comes after it stands at the end. */
export function IconRailSpacer() {
  return <span className={iconRailSpacer} aria-hidden />;
}

/** A line between two sets of a rail's items. */
export function IconRailSeparator() {
  return <span className={iconRailSeparator} role="separator" />;
}
