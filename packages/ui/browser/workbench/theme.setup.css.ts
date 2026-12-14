import "@membrillo/design/base";
import { quince } from "@membrillo/design/presets";
import { createGlobalDesignSystem } from "@membrillo/design/theme";

// The page as an app mounts it: membrillo's base styles and a preset, so the
// tests measure the layout people see (the motion tokens set, so glides play).
// A `.css.ts` file: vanilla-extract assigns the theme's styles to one.
createGlobalDesignSystem(quince);
