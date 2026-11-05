import { createDesignSystem } from "../../theme/create-design-system.ts";
import { catppuccin } from "../presets.ts";

/** The catppuccin preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(catppuccin, "catppuccin");
