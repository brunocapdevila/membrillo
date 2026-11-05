import { createDesignSystem } from "../../theme/create-design-system.ts";
import { pro } from "../presets.ts";

/** The pro preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(pro, "pro");
