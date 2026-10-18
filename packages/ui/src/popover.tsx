import { popover } from "membrillo-design/styles/popover";
import { Popover as AriaPopover, type PopoverProps } from "react-aria-components";
import { withClass } from "./class-names.ts";

export type { PopoverProps };

/** A floating surface anchored to its trigger: flips and shifts to stay in view. */
export function Popover({ className, offset = 4, ...props }: PopoverProps) {
  return <AriaPopover {...props} offset={offset} className={withClass(popover, className)} />;
}
