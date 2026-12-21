import { panel, panelPadding, type PanelVariants } from "@membrillo/design/styles/panel";
import { nestedRadius, roundCorners, vars } from "@membrillo/design/theme";
import { createContext, useContext, type HTMLAttributes } from "react";

type Depth = 0 | 1 | 2 | 3 | 4 | 5;
type Radius = keyof typeof vars.radius;
const deepest: Depth = 5;

/** What a panel passes to the panels inside it: its depth, and the radius that curves with it. */
interface Enclosing {
  depth: Depth | -1;
  innerRadius: string;
}

const EnclosingPanel = createContext<Enclosing>({ depth: -1, innerRadius: vars.radius.md });

export type PanelProps = HTMLAttributes<HTMLDivElement> &
  Omit<NonNullable<PanelVariants>, "depth" | "radius"> & {
    /** A step of the tonal ramp; by default one deeper than the enclosing panel. */
    depth?: Depth;
    /** A radius token; by default concentric with the enclosing panel. */
    radius?: Radius;
  };

/**
 * A surface that nests: each panel inside another sits one step up the ramp,
 * and its corners follow the enclosing panel's, less its padding and border.
 * When the padding is wider than the radius the inner corners come out
 * square, as concentric corners must.
 */
export function Panel({
  variant = "bordered",
  depth,
  padding = "md",
  radius,
  className,
  style,
  ...props
}: PanelProps) {
  const enclosing = useContext(EnclosingPanel);
  const own = depth ?? (Math.min(enclosing.depth + 1, deepest) as Depth);
  const borderRadius = radius ? vars.radius[radius] : enclosing.innerRadius;
  const border = variant === "bordered" ? vars.border.thin : "0px";
  const inner = {
    depth: own,
    innerRadius: nestedRadius(borderRadius, panelPadding[padding], border),
  };
  const classes = panel({ variant, depth: own, padding });
  return (
    <EnclosingPanel.Provider value={inner}>
      <div
        {...props}
        // A capsule's ends stay round whatever the theme's corner shape.
        style={{ ...(radius === "full" ? roundCorners(borderRadius) : { borderRadius }), ...style }}
        className={className ? `${classes} ${className}` : classes}
      />
    </EnclosingPanel.Provider>
  );
}
