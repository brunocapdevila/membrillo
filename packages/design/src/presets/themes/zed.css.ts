import { createDesignSystem } from "../../theme/create-design-system.ts";
import { zed } from "../presets.ts";

/** The zed preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(zed, "zed");
