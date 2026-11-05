import { createDesignSystem } from "../../theme/create-design-system.ts";
import { hardware } from "../presets.ts";

/** The hardware preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(hardware, "hardware");
