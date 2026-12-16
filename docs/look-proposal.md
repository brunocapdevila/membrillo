# The look: surfaces, emphasis, accents, controls, icons, contrast, palettes

A proposal, second version (15 December 2026). It lands with its first step, not before.

## The problem

Measured on melidrome's Song tab, Workbench theme, light and dark:

- Six surface levels 1.8–2.2% of lightness apart: one against the next reads 1.05:1. The whole ladder, canvas
  included, spans 1.2:1.
- In dark mode the canvas is near black (lightness 0.11) and every panel sits within 0.18–0.23.
- The largest region of an editor is its emptiest and, in dark, its darkest.
- Blue marks five different things in one view; a selected track is orange, every other selection blue.
- Track names, kit names, hints and labels share one size, weight and brightness.
- Five kinds of control in one view: filled chips, outlined fields, bordered buttons, bare icons, filled pads.
- Dark is light's formula with the sign turned: the same step, the same chroma, the clips' pastels turned down.

Widening the step alone does not work: at 4% the regions part, but the deepest of the six levels fail the
text-contrast tests (5 of the Workbench theme's 12), and at 5% the panels turn a heavy grey.

The tokens are sound. What is missing is the rule for using them: which surface a region takes, how loud a
text may be, what blue means, what a control looks like.

## Principles

1. **Flat.** Regions part by tone and by space, never by a line. A line stays for the high-contrast theme and
   the lines structure, which ask for it.
2. **A role, not a number.** A stylesheet says what a region is (`panel`, `well`), not which step of a ladder.
3. **One meaning a colour.** The accent says "selected" or "focused" and nothing else.
4. **Dark is designed.** Its own ladder, its own text levels, its own clip colours; not light's numbers mirrored.
5. **Guaranteed by tests.** Every rule below that is a number is a test for every preset, as text contrast is today.

## 1. Surfaces: four roles

| Role     | What takes it                                                       | Light | Dark  |
| -------- | ------------------------------------------------------------------- | ----- | ----- |
| `canvas` | The ground between tiles, the bars on it                            | 0.900 | 0.170 |
| `well`   | Sunk into a panel: lane beds, a field's inside, a viewport's ground | 0.935 | 0.205 |
| `panel`  | A tile, a track's head, a panel's header                            | 0.965 | 0.245 |
| `raised` | On a panel: a clip, a card, a node, a pad                           | 0.995 | 0.290 |

(OKLCH lightness for the Workbench theme; first numbers, tuned on pictures.)

- One role against the next: 1.07–1.15:1, where today is 1.05. Canvas to raised: 1.33 light, 1.36 dark, where
  today is 1.2.
- In both modes sunk is darker and raised is lighter: depth reads the same way whichever the mode.
- Dark's canvas leaves black (0.11 → 0.17) and its panels rise to a mid-dark grey (0.245): the range a screen
  shows well, and room under them for a well.
- An overlay (menu, popover) stays above `raised`, as today.
- **States are not surfaces.** Hovered, pressed and selected are a tint of the foreground over whatever is
  under them (about 5%, 9%, and the accent's wash), so a hover is never a neighbour's resting tone.
- An editor's empty space is `panel`; only the lanes that hold tracks are `well`s. (Mocked as a `well`, the
  whole editor went grey in light mode and its tile dissolved into the canvas.)
- `surface["0"]`–`["5"]` stay as aliases of the roles until every stylesheet has moved, then go.

Tests: the minimum ratio between adjacent roles; every text level on every role; an overlay above `raised`.

## 2. Text: three levels

| Level       | For                                         | On every role, at least |
| ----------- | ------------------------------------------- | ----------------------- |
| `primary`   | What is read first: a name, a value         | 7:1                     |
| `secondary` | What qualifies it: a kit's name, a unit     | 4.5:1                   |
| `hint`      | What is read on demand: a placeholder, help | 4.5:1 (today 3:1)       |

- A level is a brightness and a weight together: primary is medium weight, the others regular. Size does not
  carry emphasis inside a row.
- Dark's primary is not white (0.93, not 0.975): on a dark ground full white glares.
- A row has one primary. A track's head: its name primary, its kit secondary.

With section 1's numbers the three levels hold on all four roles in both modes (the lowest: hint on dark's
`raised`, 4.9:1; hint on light's canvas, 4.1:1, where no hint is drawn: the bars' text is secondary).

## 3. Colour: what each one means

- **Accent (blue):** selected, focused, the playhead. Nothing decorative, no accent icons at rest.
- **A track's colour:** inside its clips and on its icon. Not on selection: a selected track is the accent's
  wash, as a selected section is.
- **Red:** recording and danger. A track's record button at rest is a neutral ring; red when armed.
- **Clip colours in dark** are chosen for a dark ground (a deeper, more saturated tint under light notes), not
  the pastel turned down.

## 4. Controls: one family

Three shapes, each with one look:

| Shape      | Look                                                      | Replaces                             |
| ---------- | --------------------------------------------------------- | ------------------------------------ |
| **Field**  | A `well`, no border; the focus ring at 3:1                | Outlined fields                      |
| **Button** | Quiet: no fill at rest, the hover tint. Solid: the accent | Bordered toolbar buttons, bare icons |
| **Choice** | A segmented `well`, the chosen segment `raised`           | Filled chips, pads                   |

A flat fill cannot reach WCAG 1.4.11's 3:1 for a control's edge. The default accepts that, as Material's
filled fields do, and keeps 3:1 for focus and for a chosen state. The high-contrast theme, and a "strong"
contrast setting if wanted, draw the edges.

## 5. Icons: one frame, the theme's line

Each icon file set its own stroke (1.2, 1.25, 1.3, 1.4, 1.5, 1.8 and 2 were all in use) on a 16-unit grid that
scaled with the icon, so two icons side by side differed in weight and a 32-pixel one drew a line twice a
12-pixel one's. The drawings were written by hand, each to its own proportions.

- One frame, `Icon`, by Lucide's conventions: `size`, `color`, `strokeWidth`, and a line that keeps its width
  on the screen at every size (`absoluteStrokeWidth`, on unless turned off).
- The drawings are Lucide's, copied (`packages/ui/scripts/copy-lucide.mjs`, under its ISC notice): no
  dependency. A drawing Lucide lacks keeps its own paths in the same frame.
- The line is the theme's: `icon.stroke` (1px; 1.75px in the high-contrast theme), `icon.cap`, `icon.join`.
  A dot in an icon is heavier than the line, so it stays a dot at a thin one.
- Later, not built: a theme naming its own drawings (a table of name to drawing the components ask), and the
  apps' catalogue (Library, Profiler, MIDI…) leaving membrillo for the apps' own.

## 6. Contrast: a seed of the theme

How far apart things stand is one number of a theme, as its hues are: a `contrast` seed, which replaces
`surfaceStep`.

- It sets the distance between the four roles (the table of section 1 is its middle value, the level chosen
  on pictures), how far `secondary` and `hint` sit from `primary`, and whether a control draws an edge.
- A theme sets its own: the high-contrast theme is the seed at its top, with lines and edges, not a set of
  colours written out by hand.
- A person sets theirs over the theme's: soft, normal, strong, in the appearance beside density;
  `prefers-contrast: more` chooses strong, `less` soft.
- The tests hold at every value: at soft, text still reads at its level's ratio and adjacent roles still
  differ; the seed moves what is above those floors, never under them.

## 7. Palettes: what the ramps lack

The ramps are OKLCH, from seeds, with fills solved for contrast: sound. Missing, and added here:

- **Chroma by the gamut.** One chroma curve served every hue, peaking at mid lightness; a yellow is most
  vivid light and a blue dark. As built (0.6.0, `rampColor`): the curve's peak sits between the middle and
  where the screen shows the hue most vivid (a yellow's at 0.78, a blue's at 0.47), and a step's chroma is
  never more than the screen shows there, so none clips. Not a plain share of the gamut: that makes a
  yellow's 50 and 100 steps too loud to be grounds.
- **A hue that drifts.** A ramp kept one hue from light to dark. As built (`rampHue`): up to 6 degrees
  towards yellow in the lights and away from it in the darks (a red's tints orange, its shades crimson),
  none at a yellow or its opposite.
- **Vivid reads brighter.** A saturated colour looks lighter than a grey of its lightness. Where colours sit
  side by side as equals (clips, badges), their lightness is corrected for it, so none shouts.
- **A palette of categories.** Track colours are generated, not written in a studio: n hues equally loud,
  apart from each other and from the accent, still apart for colour-blind eyes; each with a light and a dark value.
- **Dark by its own rules.** Less chroma on dark surfaces, accents retuned for a dark ground, not light's ramp
  read at other steps.
- **Wide gamut.** Colours computed for Display P3 where the screen has it, sRGB as the fallback.

Dark's chroma, as built (0.7.0): a seed, `darkChroma` (0.85 in stock), the share of their chroma the
accent's and the intents' fills, text and borders keep in dark mode. Light is untouched, and so are the
ramps in `color.palette`, which belong to neither mode.

Not built: Display P3 (every colour twice, behind a media query: its own change).

Tests: no step of a ramp outside its gamut; categories a minimum apart, for normal and colour-blind vision;
categories within a band of perceived lightness.

## Steps

Each a pull request with pictures of the Song tab before and after, light and dark. Dark first where it differs.

1. **Surface roles** in `@membrillo/design`: the four roles from the `contrast` seed, state tints, the tests; the workbench's shell and
   tiles on them. melidrome's Song tab moved to them in milundo, as the proof.
2. **Text levels:** the three tokens and their tests; the Song tab's rows.
3. **Colour meanings:** selection in one colour; record at rest; dark's clip colours.
4. **Controls:** field, button, choice; the Song tab's toolbar and device strip.
5. **Icons:** the stroke token; membrillo's icons on it, then each studio's own.
6. **Palettes:** gamut-aware ramps with a hue drift; the category palette, melidrome's tracks on it.
7. **The other studios**, one each, to the roles and levels; the numbered surfaces removed.

## Open

- The four roles' exact numbers, per theme: from pictures.
- Whether a viewport (the graph, a 3D view) is a `well` or keeps a ground of its own.
