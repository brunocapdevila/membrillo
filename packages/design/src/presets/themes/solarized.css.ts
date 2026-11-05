import { createDesignSystem } from "../../theme/create-design-system.ts";
import { solarized } from "../presets.ts";

/** The solarized preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(solarized, "solarized");
