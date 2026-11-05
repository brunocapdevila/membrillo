import { createDesignSystem } from "../../theme/create-design-system.ts";
import { nord } from "../presets.ts";

/** The nord preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(nord, "nord");
