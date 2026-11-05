import { createDesignSystem } from "../../theme/create-design-system.ts";
import { gruvbox } from "../presets.ts";

/** The gruvbox preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(gruvbox, "gruvbox");
