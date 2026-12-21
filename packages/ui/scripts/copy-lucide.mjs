/**
 * Copies the drawings of the Lucide icons named below into `src/icons/lucide-nodes.ts`.
 * Run with the path of an unpacked `lucide-static` package: `node scripts/copy-lucide.mjs <dir>`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const names = `
activity arrow-up-right audio-lines audio-waveform ban brick-wall bug cable chart-line check chevron-down
chevron-left chevron-right chevron-up circle circle-question-mark circle-stop circle-x columns-2
columns-3 copy drum eighth-notes ellipsis eye eye-off file folder folder-open funnel grid-2x2 grid-3x3
grip-vertical hard-drive headphones image info keyboard keyboard-music layers layout-grid library list-video
life-buoy list list-tree lock magnet maximize-2 metronome mic midi-port minimize-2 minus monitor
moon mouse-pointer-2 move palette panel-left panel-right pause pen-tool pencil piano pin play plus redo-2
repeat rows-2 rows-3 rows-4 search settings sliders-horizontal sliders-vertical sparkles speaker square
square-play square-terminal star stethoscope sun trash triangle-exclamation-point undo-2
volume-2 volume-x workflow wrench x zoom-in zoom-out
`
  .split(/\s+/)
  .filter(Boolean);

const [dir] = process.argv.slice(2);
if (!dir) throw new Error("Give the unpacked lucide-static package's directory.");
const all = JSON.parse(readFileSync(join(dir, "icon-nodes.json"), "utf8"));
const { version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
const missing = names.filter((name) => !all[name]);
if (missing.length) throw new Error(`Not in Lucide ${version}: ${missing.join(", ")}`);

const rows = names.map((name) => `  ${JSON.stringify(name)}: ${JSON.stringify(all[name])},`);
writeFileSync(
  new URL("../src/icons/lucide-nodes.ts", import.meta.url),
  `/**
 * Drawings copied from Lucide ${version} (https://lucide.dev), ISC License, Copyright (c) Lucide
 * Icons and Contributors (some from Feather, MIT, Copyright (c) Cole Bemis). Each is the
 * elements of one icon on Lucide's 24-unit grid. Written by \`scripts/copy-lucide.mjs\`: add a
 * name there and run it, never edit this file.
 */
export type IconNode = readonly (readonly [tag: string, attributes: Readonly<Record<string, string>>])[];

export const lucideNodes = {
${rows.join("\n")}
} as const satisfies Record<string, IconNode>;

export type LucideName = keyof typeof lucideNodes;
`,
);
console.log(`${names.length} icons from Lucide ${version}`);
