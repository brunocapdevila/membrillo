import { appearanceHead, type AppearanceConfig } from "./appearance/head.ts";

/**
 * A Vite plugin: the app's page says its appearance in its head (`appearanceHead`), from the same
 * config the app gives `createAppearance`. Nothing written by hand in the page.
 */
export const appearancePage = (config: AppearanceConfig) => ({
  name: "membrillo-appearance-page",
  transformIndexHtml: (html: string) =>
    html.replace("</head>", `${appearanceHead(config)}\n</head>`),
});
