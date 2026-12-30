import { createDesignSystem } from "../../theme/create-design-system.ts";
import { amarila } from "../presets.ts";

/** The amarila preset as a theme class: its own stylesheet, loaded alone by `presets/lazy`. */
export default createDesignSystem(amarila, "amarila");
