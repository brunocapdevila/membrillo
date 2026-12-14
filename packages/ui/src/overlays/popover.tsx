import { popover } from "@membrillo/design/styles/popover";
import { useContext, useEffect, useState } from "react";
import {
  OverlayTriggerStateContext,
  Popover as AriaPopover,
  type PopoverProps,
} from "react-aria-components";
import { withClass } from "../look/class-names.ts";

export type { PopoverProps };

const dismissEvent = "membrillo:dismiss-popovers";

/** Dismiss transient surfaces before opening a global overlay, preserving enclosing dialogs. */
export function dismissPopovers() {
  if (typeof document !== "undefined") document.dispatchEvent(new Event(dismissEvent));
}

/** Return a departing overlay's focus unless another surface has already taken it. */
export function restorePopoverFocus(target: HTMLElement | null) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (target?.isConnected && target.ownerDocument.activeElement === target.ownerDocument.body)
        target.focus();
    }),
  );
}

/** A floating surface anchored to its trigger: flips and shifts to stay in view. */
export function Popover({ className, offset = 4, ...props }: PopoverProps) {
  const [skipExit, setSkipExit] = useState(false);
  const trigger = useContext(OverlayTriggerStateContext);
  const [localOpen, setLocalOpen] = useState(props.defaultOpen ?? false);
  // Match React Aria's ownership: explicit state wins over the enclosing trigger.
  const own = props.isOpen != null || props.defaultOpen != null || !trigger;
  const isOpen = own ? (props.isOpen ?? localOpen) : trigger.isOpen;
  const onOpenChange = (open: boolean) => {
    if (!own) trigger.setOpen(open);
    else {
      setLocalOpen(open);
      props.onOpenChange?.(open);
    }
  };
  useEffect(() => {
    if (!isOpen) return;
    setSkipExit(false);
    const dismiss = () => {
      onOpenChange(false);
      // A replacement overlay must not inherit a departing menu's focus scope.
      setSkipExit(true);
    };
    document.addEventListener(dismissEvent, dismiss);
    return () => document.removeEventListener(dismissEvent, dismiss);
  }, [isOpen, own, trigger, props.onOpenChange]);
  return (
    <AriaPopover
      {...props}
      shouldSkipAnimation={props.shouldSkipAnimation || (!isOpen && skipExit)}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      offset={offset}
      className={withClass(popover, className)}
    />
  );
}
