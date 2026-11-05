import { createDesignSystem } from "../../theme/create-design-system.ts";
import { arcade } from "../presets.ts";

/** The arcade preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(arcade, "arcade");
