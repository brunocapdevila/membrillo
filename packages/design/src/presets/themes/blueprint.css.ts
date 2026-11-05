import { createDesignSystem } from "../../theme/create-design-system.ts";
import { blueprint } from "../presets.ts";

/** The blueprint preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(blueprint, "blueprint");
