import { badge, type BadgeVariants } from "@membrillo/design/styles/badge";
import type { ReactNode } from "react";

export type BadgeProps = BadgeVariants & { className?: string; children: ReactNode };

/** A short word about something, read only: a tag to click is `Tag`, in a `TagGroup`. */
export function Badge({ tone, className, children }: BadgeProps) {
  const look = badge({ tone });
  return <span className={className ? `${look} ${className}` : look}>{children}</span>;
}
