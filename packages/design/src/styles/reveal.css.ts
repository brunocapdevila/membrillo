import { globalStyle } from "@vanilla-extract/css";

// A page can hide its body until these styles load, so it never shows unstyled
// (in dev, vanilla-extract's styles arrive with the scripts):
//   <style>body{visibility:hidden;animation:reveal 0s 3s forwards}@keyframes reveal{to{visibility:visible}}</style>
// This shows it again, whatever the order of the two (the animation is the
// fallback should they never load). In no cascade layer: the page's rule is in none.
globalStyle("html body", { visibility: "visible" });
