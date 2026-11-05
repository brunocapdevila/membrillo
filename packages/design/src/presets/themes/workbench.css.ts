import { createDesignSystem } from "../../theme/create-design-system.ts";
import { workbench } from "../presets.ts";

/** The workbench preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(workbench, "workbench");
