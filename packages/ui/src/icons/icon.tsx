/**
 * An icon, by Lucide's conventions: a line drawing on a 24-unit grid, drawn at `size` in
 * `color` with a line `strokeWidth` wide. The line keeps its width on the screen whatever the
 * size (`absoluteStrokeWidth`, on unless turned off), so a large icon is no heavier than a small.
 */
import { createElement, type ReactNode, type SVGProps } from "react";
import { lucideNodes, type IconNode, type LucideName } from "./lucide-nodes.ts";
import { iconStroke } from "./stroke.ts";

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "ref"> {
  /** Its side: a number of pixels or a CSS length. The text's size (`1em`) unless given. */
  size?: number | string;
  /** Its line's colour: the text's (`currentColor`) unless given. */
  color?: string;
  /** Its line's width: in pixels on the screen, or in grid units without `absoluteStrokeWidth`. */
  strokeWidth?: number | string;
  /** The line the same width at every size. On unless `false`. */
  absoluteStrokeWidth?: boolean;
}

const fixed = { vectorEffect: "non-scaling-stroke" } as const;

/** The frame every icon is drawn in; `children` its elements, or `nodes` a copied drawing's. */
export function Icon({
  size = "1em",
  color = "currentColor",
  strokeWidth = iconStroke,
  absoluteStrokeWidth = true,
  nodes,
  children,
  ...props
}: IconProps & { nodes?: IconNode; children?: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      {...props}
    >
      {nodes?.map(([tag, attributes], index) =>
        createElement(tag, { key: index, ...attributes, ...(absoluteStrokeWidth ? fixed : null) }),
      )}
      {children}
    </svg>
  );
}

/** One of the copied Lucide icons as a component; `mark` its `data-icon`, the name unless given. */
export function lucide(name: LucideName, mark: string = name) {
  const nodes = lucideNodes[name];
  const Drawn = (props: IconProps) => <Icon nodes={nodes} data-icon={mark} {...props} />;
  Drawn.displayName = `Icon(${name})`;
  return Drawn;
}
