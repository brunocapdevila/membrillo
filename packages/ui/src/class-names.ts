import { composeRenderProps } from "react-aria-components";

/**
 * A recipe's class joined with the caller's `className`, which React Aria
 * lets be a function of the component's state.
 */
export const withClass = <T>(
  base: string,
  className:
    | string
    | ((values: T & { defaultClassName: string | undefined }) => string)
    | undefined,
) => composeRenderProps(className, (extra) => (extra ? `${base} ${extra}` : base));
