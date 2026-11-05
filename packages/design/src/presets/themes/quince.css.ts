import { createDesignSystem } from "../../theme/create-design-system.ts";
import { quince } from "../presets.ts";

/** The quince preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(quince, "quince");
