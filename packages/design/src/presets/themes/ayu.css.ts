import { createDesignSystem } from "../../theme/create-design-system.ts";
import { ayu } from "../presets.ts";

/** The ayu preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(ayu, "ayu");
