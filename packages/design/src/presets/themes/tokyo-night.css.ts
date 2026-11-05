import { createDesignSystem } from "../../theme/create-design-system.ts";
import { tokyoNight } from "../presets.ts";

/** The tokyoNight preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(tokyoNight, "tokyo-night");
