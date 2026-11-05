import { createDesignSystem } from "../../theme/create-design-system.ts";
import { liquid } from "../presets.ts";

/** The liquid preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(liquid, "liquid");
