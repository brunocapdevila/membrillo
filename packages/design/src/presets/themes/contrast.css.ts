import { createDesignSystem } from "../../theme/create-design-system.ts";
import { contrast } from "../presets.ts";

/** The contrast preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(contrast, "contrast");
