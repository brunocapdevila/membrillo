import { button, type ButtonVariants } from "@membrillo/design/styles/button";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";
import { withClass } from "../look/class-names.ts";

export type ButtonProps = AriaButtonProps & NonNullable<ButtonVariants>;

/** A button: React Aria's press, focus and hover handling, membrillo's look. */
export function Button({ intent, size, iconOnly, className, ...props }: ButtonProps) {
  return (
    <AriaButton {...props} className={withClass(button({ intent, size, iconOnly }), className)} />
  );
}
