import type { Appearance } from "./state.ts";

/**
 * How an app keeps its appearance: where it is stored and what it is until chosen. One value,
 * given to `createAppearance` and to the page's head (`appearanceHead`, the `@membrillo/design/vite`
 * plugin), so the first paint and the app never disagree.
 */
export interface AppearanceConfig<Theme extends string = string> {
  storageKey: string;
  defaults: Appearance<Theme>;
  /** An older key holding "light" or "dark", read when nothing newer is stored. */
  earlierModeKey?: string;
}

/** The colour scheme of a mode: its own, or the system's for "system" (and none given). */
const schemeOf = (mode: string | undefined) =>
  mode === "light" || mode === "dark" ? mode : "light dark";

/**
 * What a page's head says before its script: the default mode as `color-scheme`, and a few lines
 * that paint the mode stored for this app instead, before the first frame (a light mode on a dark
 * system paints light). The appearance clears it once it shows, its classes saying the mode then.
 */
export function appearanceHead({ storageKey, defaults, earlierModeKey }: AppearanceConfig): string {
  const earlier = earlierModeKey
    ? `if(!m){var e=localStorage.getItem(${JSON.stringify(earlierModeKey)});if(e==="light"||e==="dark")m=e}`
    : "";
  const script =
    `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||"null"),m=s&&s.mode;` +
    earlier +
    `if(m==="light"||m==="dark"||m==="system")` +
    `document.documentElement.style.colorScheme=m==="system"?"light dark":m}catch(e){}`;
  return `<meta name="color-scheme" content="${schemeOf(defaults.mode)}" />\n<script>${script}</script>`;
}
