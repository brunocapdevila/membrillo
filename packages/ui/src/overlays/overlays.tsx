import {
  dialog,
  dialogActions,
  dialogHeading,
  modal,
  modalOverlay,
  toast,
  toastContent,
  toastDescription,
  toastRegion,
  toastTitle,
  tooltip,
  tooltipArrow,
} from "@membrillo/design/styles/overlays";
import type { ReactNode } from "react";
import {
  Dialog as AriaDialog,
  Heading,
  Modal as AriaModal,
  ModalOverlay,
  Text,
  OverlayArrow,
  Tooltip as AriaTooltip,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as AriaToastContent,
  UNSTABLE_ToastQueue as AriaToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
  type DialogProps,
  type ModalOverlayProps,
  type TooltipProps,
} from "react-aria-components";
import { Button } from "../actions/button.tsx";
import { withClass } from "../look/class-names.ts";

export { DialogTrigger, TooltipTrigger } from "react-aria-components";

export function Tooltip({ className, offset = 8, children, ...props }: TooltipProps) {
  return (
    <AriaTooltip {...props} offset={offset} className={withClass(tooltip, className)}>
      {(state) => (
        <>
          {/* A point towards what it names, on the side it opens from. */}
          <OverlayArrow className={tooltipArrow}>
            <svg width={8} height={8} viewBox="0 0 8 8" aria-hidden>
              <path d="M0 0 4 4 8 0Z" />
            </svg>
          </OverlayArrow>
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </AriaTooltip>
  );
}

/** A modal over a scrim: focus is trapped inside, Escape and the scrim dismiss it. */
export function Modal({
  className,
  isDismissable = true,
  children,
  ...props
}: Omit<ModalOverlayProps, "className"> & { className?: string }) {
  return (
    <ModalOverlay {...props} isDismissable={isDismissable} className={modalOverlay}>
      <AriaModal className={className ? `${modal} ${className}` : modal}>{children}</AriaModal>
    </ModalOverlay>
  );
}

export type DialogBodyProps = Omit<DialogProps, "children"> & {
  title?: string;
  children: ReactNode;
  /** Buttons at the foot, such as Cancel and OK. */
  actions?: ReactNode;
};

/** A dialog's content: heading, body and actions. */
export function Dialog({ title, children, actions, className, ...props }: DialogBodyProps) {
  return (
    <AriaDialog {...props} className={className ? `${dialog} ${className}` : dialog}>
      {title && (
        <Heading slot="title" className={dialogHeading}>
          {title}
        </Heading>
      )}
      {children}
      {actions && <div className={dialogActions}>{actions}</div>}
    </AriaDialog>
  );
}

export interface ToastMessage {
  title: string;
  description?: string;
}

/**
 * Toasts: `toasts.add({ title })` from anywhere, `<Toasts />` once in the app.
 * React Aria marks its toasts unstable; this wrapper is the only place to change.
 */
export const toasts = new AriaToastQueue<ToastMessage>({ maxVisibleToasts: 4 });

export function Toasts() {
  return (
    <AriaToastRegion queue={toasts} className={toastRegion}>
      {({ toast: item }) => (
        <AriaToast toast={item} className={toast}>
          <AriaToastContent className={toastContent}>
            <Text slot="title" className={toastTitle}>
              {item.content.title}
            </Text>
            {item.content.description && (
              <Text slot="description" className={toastDescription}>
                {item.content.description}
              </Text>
            )}
          </AriaToastContent>
          <Button slot="close" intent="ghost" size="sm" iconOnly aria-label="Close">
            ×
          </Button>
        </AriaToast>
      )}
    </AriaToastRegion>
  );
}
