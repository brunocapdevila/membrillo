import { styleVariants } from "@vanilla-extract/css";
import { densityScale } from "./contract.css.ts";

/**
 * Colour mode of a subtree: every colour token is a `light-dark()`, so the mode
 * is only `color-scheme`, and modes nest (a dark panel in a light page).
 */
export const colorMode = styleVariants({
  system: { colorScheme: "light dark" },
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
});

/** Density of a subtree: scales spacing and control sizes, never type or radius. */
export const density = styleVariants({
  compact: { vars: { [densityScale]: "0.8" } },
  regular: { vars: { [densityScale]: "1" } },
  comfortable: { vars: { [densityScale]: "1.25" } },
});
