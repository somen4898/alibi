---
name: Whelkwise
description: A calm daily deduction puzzle set on a sunny British seafront, played one-handed on a phone.
colors:
  sand: "#F6E7C8"
  shell: "#FBF4E4"
  wet-sand: "#EBD5A9"
  navy: "#1E2A44"
  navy-muted: "#4A5670"
  coral: "#E8603C"
  coral-ink: "#9A3818"
  sea: "#A9D3DC"
  sea-ink: "#1F5468"
  hc-paper: "#FFFFFF"
  hc-ink: "#0A1222"
  hc-ink-muted: "#2B3550"
  hc-coral-ink: "#7A2A0F"
  hc-sea: "#CFE7EE"
  hc-sunk: "#F0F0F0"
typography:
  display:
    fontFamily: "'Bricolage Grotesque Variable', 'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "'Bricolage Grotesque Variable', 'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "'Bricolage Grotesque Variable', 'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  clue:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  body:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.005em"
  small:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.005em"
  map-label:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.005em"
  map-mark:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.02em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  round: "50%"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "7": "32px"
  "8": "48px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.sand}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "48px"
  button-secondary:
    # plus border: 2px solid {colors.navy} (borders are outside the 8-prop component schema; see Components > Buttons)
    backgroundColor: "{colors.shell}"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "48px"
  button-primary-disabled:
    # plus border: 2px dashed {colors.navy-muted}
    backgroundColor: "{colors.shell}"
    textColor: "{colors.navy-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "48px"
  button-on-bar:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "44px"
  header-button:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.navy}"
    typography: "{typography.small}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "44px"
  mark-button:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "56px"
  move-sheet:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.navy}"
    rounded: "{rounded.lg}"
    padding: "16px"
  clue-panel:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.navy}"
    typography: "{typography.clue}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  person-token:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.navy}"
    rounded: "{rounded.round}"
    size: "44px"
  action-bar:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.sand}"
    padding: "8px 16px"
    height: "64px"
---

# Design System: Whelkwise

> Produced by `impeccable` (new work, Operate mode) on 2026-12-10, informed by `web-effects-library` (references, see `design-references.md`) and `ui-ux-pro-max --design-system` (product reasoning, UX and accessibility rules). Product truth lives in `PRODUCT.md`. This file is the authority on look; tokens are normative and `src/app.css` implements them as CSS custom properties (section "Token implementation" below).
>
> Written **before** the build, by instruction of the task brief (documents first, components later). impeccable normally writes DESIGN.md from the finished build; the first build task must check its result against this file and refresh it where reality differs.

## Overview

**Direction: "Painted huts".** Whelk Bay is drawn the way a seafront is painted: flat, fresh, weatherproof colour on timber, fitted together in blocks like a 1930s railway poster, with a strong horizon. The sea is a flat band at the top of the board; the beach is sand below it; the promenade railing (the navy action bar) runs along the bottom under the player's thumb. It is daylight, not noir, and it is a map of places, not a grid of cards.

Scene that sets light or dark: an adult on a phone in daylight, at a kitchen table or on a bus, in the ten minutes over a cup of tea. That forces a **light** sand ground with deep navy ink. There is no dark theme this phase; high contrast is the alternative palette.

Mode: **Operate.** The player must know where everything is before they notice the world. The world lends four things only: type, palette, density and one signature move. Layout, navigation and controls stay standard web controls (real `<button>`s, a native `<dialog>` for settings, a plain header).

**Signature move: the deckchair stripe.** When a clue is shown, every person it covers on the map gets a striped ring (alternating navy and coral dashes, like deckchair canvas), and the clue's words get a thick coral-ink underline. The stripe is a *pattern*, so it reads without colour. It is used for clue scope and nothing else, so it always means "this clue is about these people".

Colour strategy: **full palette with committed regions**: sea owns the top of the board, sand owns the ground, shell-white owns the reading surfaces (clue panel, move sheet), navy owns the ink and the bottom bar, coral belongs to Clem and the stripe. Colour commits by region, not by scattered accents.

How the direction was chosen (impeccable `concept-seed --scope direction --mode operate`, seed reference `seed:ad151cab11fb66fe`, assigned index 3). Grounded candidates, by resonance with the audience's seaside world:
1. An Admiralty chart of the bay (soundings, buoys, a legend).
2. A 1930s railway seaside poster (flat jigsaw colour; see `design-references.md`).
3. **A row of painted beach huts and deckchair canvas (assigned and built).**
4. A sunny seaside postcard with stamp and postmark.
5. Pier and promenade enamel signs.
6. The newspaper puzzle page.
7. Seaside rock and sweet-shop jar labels.

The poster's flat-colour discipline (2) is folded into the huts world, since both are flat painted colour. Challengers dealt by the roll, fused and weighed on audience identification and product clarity (no live user could be asked; verdicts are the implementer's, see the task report):
- *Star atlas* (navy chart, ranked dots, ringed object): **competitive** on product clarity (nodes and lines are our board), loses audience identification (night, not a sunny day). Raise kept: **one ring vocabulary**. Focus, selection and clue scope are three distinct, fixed ring styles and nothing else draws rings.
- *Cassette J-card*: declined. Raise kept: **a fixed capacity**. Like a tape side, the case screen has a fixed budget against `100dvh`: at 660px tall or more, header, board, clues and action bar fit without page scroll. When a map needs more room, the clue panel and then the board give way inside their own regions (Layout > Board fit), never the page.
- *Botanical folio*: declined. Raise kept: **one scale across the week**. Person tokens and labels are the same size on Monday's 10 huts and Sunday's 20 spots; tokens never shrink; a map that needs more room takes it from the clue panel, then scrolls inside the board region.
- *Saville catalog sleeve*: declined. Raise kept: **one fact, one place**. The case number, weekday and difficulty appear once, in the case line, not repeated in the board or bar.
- *Dark developer console*: declined. Raise kept: **isolated destructive actions**. "Reset my data" sits alone at the end of Settings with space around it and a confirmation step.
- *Ikeda datamatics*: declined. Raise kept: **reduce motion is a designed still**. Every animated moment has a finished still state, not a skipped animation.

Calibration self-check: sand plus coral sits near the "warm cream plus terracotta" rut, but the palette is pinned by Clem's brief (coral `#E8603C`, sand `#F6E7C8`, navy `#1E2A44`), so the brief wins. What keeps it out of the rut: no serif, and no hairline borders anywhere (surfaces are borderless; control boundaries are 2px); colour owns whole regions (sea band, navy bar); and the stripe is the identity.

## Colors

### Primary
- **Navy** `#1E2A44` (Clem's outline and eyes, deep sea): all text and ink, mark glyphs, links on the map, the action bar, primary buttons, the focus ring on light grounds.
- **Sand** `#F6E7C8` (Clem's underside and hanky): the page ground and the beach on the board; text colour on navy.

### Secondary
- **Coral** `#E8603C` (Clem's shell): Clem, the coral dashes of the deckchair stripe, small decorative fills. **Never text, and never the only edge of anything**: coral on sand is 2.79:1, so every coral shape carries a navy outline or sits beside navy dashes.
- **Coral ink** `#9A3818`: the text-safe coral, for the clue-scope underline and the rare emphasised word on sand, shell or wet sand. Never on sea (4.42:1).

### Tertiary
- **Sea** `#A9D3DC`: the sea band at the top of every board, and nothing else.
- **Sea ink** `#1F5468`: wave lines, the tide line on the board, water-crossing links (ferry, rope bridge) drawn dashed.

### Neutral
- **Shell** `#FBF4E4`: reading surfaces (clue panel, move sheet, dialogs, person tokens).
- **Wet sand** `#EBD5A9`: sunk areas (the solved replay track, the settings group backgrounds), decorative dividers.
- **Navy muted** `#4A5670`: secondary text (case line meta, captions, the mark word under a name).

### Named rules
- **No state by colour alone.** Honest is an outlined circle plus the word "Honest"; Fiddler a filled diamond plus the word "Fiddler". Clue scope is a striped ring plus an underline. A blocked move is the words "Not proven yet" plus Clem's shrug. Colour only ever repeats what a shape or a word already says.
- **Marks are ink, not traffic lights.** Both marks are navy. There is no green for Honest and no red for Fiddler: everyone tells the truth, and a Fiddler mark is a correct deduction, not an error.
- **No alarm colours.** There is no error red in the game. "Not proven yet" is information, not a failure.

### Contrast (WCAG 2.x relative luminance, computed 2026-12-10)

Text pairs (AA requires ≥ 4.5:1 for normal text):

| Foreground | Background | Ratio | Use |
|---|---|---|---|
| navy `#1E2A44` | sand `#F6E7C8` | **11.69** | body text, headings, header |
| navy `#1E2A44` | shell `#FBF4E4` | **13.04** | clue text, sheet, tokens |
| navy `#1E2A44` | wet sand `#EBD5A9` | **9.95** | text in sunk groups |
| navy `#1E2A44` | sea `#A9D3DC` | **8.87** | map labels over the sea band |
| sand `#F6E7C8` | navy `#1E2A44` | **11.69** | action-bar text, primary button label |
| sand `#F6E7C8` | navy hover `#2A3858` | **9.52** | primary button label on hover |
| navy muted `#4A5670` | sand `#F6E7C8` | **6.02** | meta text |
| navy muted `#4A5670` | shell `#FBF4E4` | **6.71** | mark word, captions |
| navy muted `#4A5670` | wet sand `#EBD5A9` | **5.12** | captions in sunk groups |
| coral ink `#9A3818` | sand `#F6E7C8` | **5.82** | emphasis, underline |
| coral ink `#9A3818` | shell `#FBF4E4` | **6.49** | scoped clue underline |
| coral ink `#9A3818` | wet sand `#EBD5A9` | **4.95** | emphasis in sunk groups |
| sea ink `#1F5468` | shell `#FBF4E4` | **7.59** | links styled as sea |
| sea ink `#1F5468` | sea `#A9D3DC` | **5.16** | text on the sea band |

Disallowed text pairs: coral on sand (2.79), coral on shell (3.11), white on coral (3.40), navy on coral (4.20), coral ink on sea (4.42).

Non-text pairs (WCAG 1.4.11 requires ≥ 3:1 for UI boundaries, focus rings and meaningful graphics): navy ring on sand 11.69, on shell 13.04, on sea 8.87; sand ring on navy 11.69; navy mark glyphs on shell 13.04; the selected (inverse) token: sand glyph on navy fill 11.69 and its navy edge on sand 11.69; the referenced-clue 2px navy border on shell 13.04; the disabled primary's dashed navy-muted border on sand 6.02. (Fix round 1 added no new colours, only these uses of existing pairs.) Coral graphics (2.79 on sand, 3.11 on shell) never stand alone; their meaning is always carried by a navy outline or navy dashes beside them.

### High-contrast set (`[data-contrast="high"]`)

Same layout, same shapes; a white paper ground, near-black ink, 2px solid borders on every control and surface, no shadows, and the stripe drawn with thicker ink dashes.

| Token | Normal | High contrast |
|---|---|---|
| ground | sand `#F6E7C8` | paper `#FFFFFF` |
| surface | shell `#FBF4E4` | paper `#FFFFFF` |
| sunk | wet sand `#EBD5A9` | `#F0F0F0` |
| ink | navy `#1E2A44` | `#0A1222` |
| ink muted | `#4A5670` | `#2B3550` |
| accent ink | `#9A3818` | `#7A2A0F` |
| sea | `#A9D3DC` | `#CFE7EE` |
| coral (graphic) | `#E8603C` | `#E8603C` with 2px ink outline |
| bar | navy | `#0A1222` |
| on-bar text | sand | `#FFFFFF` |

| Foreground | Background | Ratio |
|---|---|---|
| ink `#0A1222` | paper `#FFFFFF` | **18.71** |
| ink muted `#2B3550` | paper `#FFFFFF` | **12.15** |
| accent ink `#7A2A0F` | paper `#FFFFFF` | **9.70** |
| ink `#0A1222` | sea `#CFE7EE` | **14.54** |
| ink `#0A1222` | sunk `#F0F0F0` | **16.42** |
| ink muted `#2B3550` | sunk `#F0F0F0` | **10.67** |
| paper `#FFFFFF` | bar `#0A1222` | **18.71** |
| ink `#0A1222` | coral `#E8603C` (graphic edge) | **5.50** |

Every high-contrast text pair clears AAA (7:1).

## Typography

- **Display: Bricolage Grotesque** (variable, `@fontsource-variable/bricolage-grotesque` 5.3.1, bundled locally). A grotesque with ink traps and slight wobble at large optical sizes, like the hand-painted lettering on a hut door or a prom kiosk. Used only for the title, screen headings and sheet titles, never for clue text or controls.
- **Text and UI: Atkinson Hyperlegible Next** (variable, `@fontsource-variable/atkinson-hyperlegible-next` 5.3.1, bundled locally). Designed by the Braille Institute for low-vision readers; distinct letterforms (I l 1, O 0) matter in clue text and names read once and acted on.
- Both are pinned exact versions with no `^`, imported in `main.ts`; no CDN. Fallback `system-ui, sans-serif` with `font-display: swap`.

### Hierarchy

| Token | Face | Size / line height | Weight | Use |
|---|---|---|---|---|
| display | Bricolage | 1.75rem (28px) / 1.1, -0.02em | 700 | "Whelkwise" in the header |
| heading | Bricolage | 1.5rem (24px) / 1.2 | 700 | "Sorted!", screen headings |
| title | Bricolage | 1.25rem (20px) / 1.25 | 600 | sheet title (the person's name), dialog titles |
| clue | Atkinson | 1.125rem (18px) / 1.45 | 400 | clue text, Clem's lines |
| body | Atkinson | 1rem (16px) / 1.5 | 400 | general copy, tutorial captions |
| label | Atkinson | 1rem (16px) / 1.2 | 700 | button labels |
| small | Atkinson | 0.875rem (14px) / 1.4 | 400 | case line meta, header button words, countdown |
| map-label | Atkinson | 0.875rem (14px) / 1.15 | 700 | names on the board |
| map-mark | Atkinson | 0.8125rem (13px) / 1.1, +0.02em | 700 | "Honest"/"Fiddler" under a name on the board |

### Named rules
- **Nothing below 13px.** The smallest text is the mark word on the board, and it is bold.
- **Tabular figures** (`font-variant-numeric: tabular-nums`) for the timer, the countdown and "moves left", so numbers don't jitter.
- **Sizes in rem**, so browser text zoom works; the board re-lays out rather than truncating names.
- Clue text measure ≤ 60ch; headings use `text-wrap: balance`.

## Layout

Design viewport **390×844 CSS px**, portrait, one-handed. Minimum supported width 320px. Above 600px the app is a centred column, max 480px wide; the board can grow to 560px on desktop.

The case screen is budgeted against `100dvh` (never `100vh`, so mobile browser chrome is accounted for). **660px is the minimum height at which the whole screen fits without any scrolling** (56 header + 28 case line + 360 board + 112 clue panel at 2 rows + 64 action bar + 32 gaps = 652px, rounded up; 680px while the banner shows); at 390×844 there is about 180px of slack, which goes to the board and the clue panel. Top to bottom:
1. **Header** (56px, sand): "Whelkwise" left; "How to play" and "Settings" buttons right, each an icon above a visible word (see Components > Header).
2. **Case line** (≈28px, wraps to two lines on a phone): "Case 12 · Wednesday · Medium" (a level-2 heading, focused when the player moves to a new case), any Warm-up or Catch-up tag, and "New case at midnight UK time" with its countdown, in `small`, navy muted. One fact, one place. **No running timer during play** (D24): solve time is measured, saved and shown only after solving (the solved screen and the share card), so the case stays calm.
   - **Banner slot.** When "Today's case is ready" appears, the banner **replaces the case line** in this row until it is acted on or closed (a 44px "Close"; it returns at the next day change), and the case line returns; the midnight countdown has no meaning then and goes with it. The banner is 56px tall where its line and buttons fit one row (on a phone the line sits above its two buttons, about 100px) (shell surface, Level 0, no shadow: it sits in the layout, never over anything) with its text and a 44px button. The extra 28px comes **from the clue panel first** (down to its 2-row minimum), never from the board's 360px minimum. With the banner showing, the screen fits without scrolling at **680px** or taller (56 header + 56 banner + 360 board + 112 clue panel + 64 action bar + 32 gaps); below 680px the board-scroll fallback (Board fit, step 4) applies until the banner goes.
3. **Board** (its natural height: rows at full spacing, top-aligned under the sea band; it shrinks toward 360px, or its natural height if that is less, only on short screens, and the slack on tall screens goes to the clue panel, not to empty sand): inline SVG. **The sea is always at the top**: a sea band fills the top of the board, with a sea-ink tide line where it meets the sand. Links are drawn as the things they are: walls as short solid navy strokes, paths as dotted lines, water crossings (ferry, rope bridge) as dashed sea-ink lines. People are tokens on the sand.
4. **Clue panel** (everything the board leaves, often 250px+ at 390×844; minimum 2 clue rows, ≈ 112px, when the board needs room; shell surface, radius lg): the revealed clues as a list of buttons; the list scrolls inside itself if it overflows, the page never does.
5. **Action bar** (64px, navy, the prom railing): Clem (48px) and "Ask Clem" on the left, "N moves left" on the right. It sits in the thumb zone and respects `env(safe-area-inset-bottom)`.

The **move sheet** opens next to the chosen person (above or below the token, whichever has room), never over the action bar and never hiding the chosen token.

### Spacing

4px base. Tokens `--space-1` … `--space-8` = 4, 8, 12, 16, 20, 24, 32, 48px. Tight inside a group (4–8px), 16px between groups, 24px+ between regions. More space above a heading than below it.

### Targets

- Every interactive target is **≥ 44×44 CSS px** at 390×844, with **≥ 8px** between neighbouring targets.
- Person tokens draw at 44px; the whole token group is the hit area (Board fit, rule 2). All measurements are in **rendered screen pixels**, after the SVG `viewBox` scale.
- Mark buttons in the sheet are 56px tall and at least 120px wide.

### Board fit (binding for the Board task)

The board layout function maps each position's map coordinates to screen pixels, then places labels. Tokens never shrink, at any map size.

1. **Spacing.** Rendered token centres are **≥ 56px apart**, and each token's label box (name plus mark word) overlaps no other token and no other label.
2. **One button per person.** The token group (circle, name and mark word) is one button and one hit area. The hit area may extend beyond the drawn 44px circle to cover the label, provided no two hit areas come within 8px of each other.
3. **Label placement, per position.** Below the token by default. Where another position sits within 1 map unit vertically below it (so a label below would collide), the label goes left or right instead. The layout uses the map's side hint if the map data ever carries one (the engine format has none today); otherwise it picks the first side, right then left, that satisfies rule 1.
4. **Fallback order** when rule 1 can't be met in the board's current height:
   1. Collapse the clue panel to its minimum of 2 clue rows, with the rest behind a "show all clues" toggle button, and give the freed height to the board.
   2. Then the board scrolls vertically inside its own region. The sea band stays at the top of the board's scroll area; the header, case line, clue panel and action bar never scroll away. Focusing a token, or selecting a clue, scrolls its people into view (`block: "nearest"`; instant under reduce motion).
   3. Tokens never shrink. No custom pinch-zoom (browser zoom stays available).
5. **Height budget.** Regions are sized against `100dvh`. At **660px** or taller the whole screen fits without any scrolling for maps that pass rule 1 at the board's minimum 360px; below that, step 4 applies.
6. **Required test** (owned by the Board task): a deterministic test lays out **every map in `engine/maps/`** at **390×664** and **390×844** and asserts rule 1 (centre distance ≥ 56px, no label box overlapping another token or label) and the 8px gap between hit areas from rule 2, with whichever fallback from step 4 the layout chose.

### Z-index scale
`--z-board: 1`, `--z-header: 10`, `--z-bar: 20`, `--z-sheet: 30`, `--z-dialog: 50`. (The banner sits in the layout and needs no layer.)

## Elevation & Depth

Flat by default: the world is painted, not stacked. Surfaces are separated by colour region (sand, shell, navy), not by shadow.

- **Level 0** (everything at rest): no shadow. Shell surfaces on sand have no border either; the 1.12:1 tone step plus spacing separates them. Where a surface must read as a control boundary, it gets a 2px navy border.
- **Level 1** (the move sheet): `--elev-1: 0 10px 28px -6px rgb(30 42 68 / 0.28), 0 2px 6px rgb(30 42 68 / 0.12)`. Shadow only, no border (declare elevation once).
- **Level 2** (dialogs: settings, how to play): `--elev-2: 0 18px 48px -8px rgb(30 42 68 / 0.35)` over a `rgb(30 42 68 / 0.45)` scrim.
- **High contrast:** no shadows. Level 1 and 2 surfaces get a 2px ink border instead.

## Shapes

- Radii: `--radius-sm` 6px (chips, small tags), `--radius-md` 10px (buttons), `--radius-lg` 14px (clue panel, sheet, dialogs), `--radius-round` 50% (person tokens, Clem's button frame).
- **Mark glyphs** (authored SVG, 2.5px navy stroke, drawn at 20px inside the token and at 24px on the mark buttons):
  - Honest: an **outlined circle**.
  - Fiddler: a **filled diamond** (a square rotated 45°).
  - Each is always set beside its word. Never ✓, ✗, crossed fingers or emoji.
- **Icons:** one authored family, 24px box, 2px navy stroke, round caps and joins (a question-mark buoy for How to play, a ship's wheel for Settings). No icon fonts, no emoji in UI chrome. Emoji appear only in the plain-text share card, which is output, not UI.
- **Clem** is hand-made SVG in his three flat colours plus navy outline (24/48/96px). He sits in the action bar and on the solved screen, never on the board.

## Components

### Buttons
- **Primary** (navy fill, sand label, radius md, 48px tall): one per view at most ("Copy result", "Play today's case").
- **Secondary** (shell fill, navy label, 2px navy border): "Why not?", "Show me how", dialog actions.
- **On-bar** (sand fill, navy label, 44px): "Ask Clem" on the navy action bar.
- **Header buttons** (sand fill, 44px, icon plus word in `small`): "How to play", "Settings".
- States: hover darkens the fill one step (navy → `#2A3858`; shell → wet sand); press scales to 0.97 over `--dur-press`; disabled keeps its text contrast but drops the border to dashed and shows its reason in text. A **disabled primary** has no solid border to dash, so it changes form: shell fill, navy-muted label (6.71:1) and a 2px dashed navy-muted border (6.02:1 against sand), with its reason in text beside it. Every button shows its label; none is icon-only.

### Person token (board)
- A 44px shell circle with a 2px navy edge, the mark glyph inside once marked, the first name below in `map-label`, and the mark word under the name in `map-mark`, navy muted.
- Accessible name: "Mabel, ice-cream seller, not yet marked" / "…, marked Honest".
- Starting people (given at the start) look exactly like marked people; no special colour.

### Ring and state vocabulary (the only rings in the app)
1. **Focus:** off the board, a 3px solid CSS outline at 2px offset (`--focus-width`, `--focus-offset`), navy on light grounds and sand on navy. On the board, a 3px ring drawn at radius 25–28px, 1px clear of the token edge (band table below). Every focusable element has one via `:focus-visible`; it is never removed.
2. **Selected** (the person whose sheet is open): on the board, the **inverse token** (navy fill, sand glyph; see the band table below) plus the sheet pointing at the token. It is the one state that is not a ring, so it can't collide with the other two.
3. **Clue scope (the deckchair stripe):** the token's own edge becomes a 4px stripe of alternating navy and coral dashes (`stroke-dasharray: 6 4` navy over a coral base) at radius 20–24px, replacing its plain 2px edge. It is not a separate ring and has no offset. The matching clue gets a 3px coral-ink underline (`text-underline-offset: 4px`) and the accessible state `aria-pressed="true"`. In high contrast the coral base turns ink at 50% so the dashes stay legible as a pattern.

**On the board** the three states use separate bands and channels so they never overlap, and nothing reaches past radius 28px, half the 56px minimum centre spacing, so rings on neighbouring tokens never touch. Radii are measured from the token centre on its 22px-radius circle:

| State | Drawn as | Radius band |
|---|---|---|
| Clue scope | the token's own edge becomes the 4px deckchair stripe (replacing its plain 2px edge) | 20–24px |
| Focus | 3px solid ring (`--color-focus`), 1px clear of the edge | 25–28px |
| Selected | **inverse token**: navy fill with the mark glyph in sand, no ring; a 1px sand keyline separates the fill from the edge | fill inside 19px, keyline 19–20px |

All three can apply at once (a scoped person, focused, with their sheet open): inverse fill, striped edge and focus ring together, each in its own band. Precedence only matters for colour: the focus ring is always drawn last, on top. The selected token also has `aria-expanded="true"`. Off the board (buttons, clue rows), focus is the CSS outline above.

**Scoped and selected together** (navy fill inside a striped edge): the sand keyline keeps the stripe's navy dashes against sand on both sides, so the pattern reads the same as on an unselected token. Contrast: navy dashes against the sand keyline and the sand ground **11.69:1**; the fill's edge against the keyline 11.69:1; sand glyph on navy fill 11.69:1. The coral dashes (2.79:1 against sand) are never adjacent to the fill and carry no meaning alone; the navy dashes carry the pattern. In high contrast the same pairs are ink against white, 18.71:1.

**Accessible cue for scope:** the selected clue button carries `aria-pressed="true"` and an `aria-describedby` pointing to a visually hidden list of the people it covers ("About: Pearl, Raj, Kofi"), so a screen-reader user hears who the clue covers without scanning the board.

### Clue panel
Shell surface, radius lg, each clue a full-width button (≥ 44px) with the speaker's first name in bold, then the clue in `clue`. Unrevealed clues are not shown. The newly revealed clue enters with the reveal motion.

### Move sheet
Shell, radius lg, Level 1. Title: the person's name and role (`title`). Two mark buttons side by side, each with its glyph and word: "Honest", "Fiddler". Keyboard: **H**, **F**, **Escape** closes and returns focus to the token. After a blocked move, the sheet's body changes in place to "Not proven yet" (`clue`, navy), Clem's shrug at 48px beside it, and a secondary "Why not?" button; nothing shakes, nothing turns red.

### Clem's line
Clem speaks in a speech strip docked to the top of the action bar (shell, radius lg, navy text in `clue`), over the lower edge of the clue panel, never over the board. It is visual only (not itself a live region); when it opens, its text is announced through the app's single status region (Accessibility). It closes with a "Close" button or on the next action. **While the strip is open, the clue panel gains bottom padding equal to the strip's height** (measured, `--strip-height`), so no clue can sit hidden under it.

### Hint and Why not?
Both use Clem's strip. Each hint step needs its own tap, and Clem never offers one unasked.

| Step | Clem | Strip content | Buttons |
|---|---|---|---|
| Hint level 1 (look here) | pondering | a line naming the clue-givers ("Have a squint at what Pearl and Raj said.") | "Next hint", "Close" |
| Hint level 2 (an area) | pondering | a line naming the area by its display name, **as text only**: no area is drawn or tinted on the board | "Next hint", "Close" |
| Hint level 3 (who and why) | pondering | the person, their status and the reason, naming the clues | "Close" |
| Why not? | shrug | only "{name} could still be {honest / a fiddler}." | "Close" |

- **Referenced clues** (named by a hint, or about that person for Why not?) get a highlight that is neither a ring nor a colour: a **full 2px navy border** around the clue button plus a leading 16px claw glyph (`aria-hidden`), and an `aria-describedby` description ("Clem is pointing at this clue"). A full border is used instead of the suggested one-sided bar because impeccable's craft floor refuses side bars on rounded boxes; the cue is the same weight. It clears when the strip closes.
- Clue scope (the stripe) is independent: the player can still tap a referenced clue to see who it covers.
- Hint and Why not? never mark anyone, never show the arrangement, and never highlight people on the board for the player.

### Header
A plain header with an `h1` "Whelkwise" on the left and two buttons on the right: "How to play" and "Settings".
- **Each button is its icon (24px) above its word** (`small`), 48px tall, as wide as the word plus horizontal padding (min 44px). The words stay visible at every width; icon-only buttons are not allowed.
- **From 360px up:** 8px button padding each side, 12px header side padding, 16px between title and buttons, 8px between buttons. Estimated widths ("How to play" ≈ 75px of text, "Settings" ≈ 55px, title at 1.75rem ≈ 145px): 12 + 145 + 16 + (75 + 16) + 8 + (55 + 16) + 12 = **≈ 355px**, which fits 390px with ≈ 35px to spare.
- **Below 360px** (down to the 320px minimum): the title steps down to 1.375rem (≈ 115px), button padding drops to 4px each side, header side padding to 8px, and the title-to-buttons gap to 12px: 8 + 115 + 12 + (75 + 8) + 8 + (55 + 8) + 8 = **≈ 297px**, which fits 320px with ≈ 23px to spare. No wrapping, no truncation.
- These widths are estimates from average glyph widths; the app-shell task must check the header for overflow at 320px with the real fonts.

### Dialogs
Settings and How to play open as native `<dialog>` with a visible "Close" button, Escape support and focus return. Settings rows are 48px with labelled switches (a switch shows "On"/"Off" as text, not only by knob position).

### Solved screen
"Sorted!" (`heading`), Clem's solved expression at 96px, the rank as emoji plus word, the share text in a shell panel, one primary "Copy result", secondary "Show me how", and "Tomorrow's case lands at midnight UK time." No confetti.

### Share card preview
- The preview is the exact share text in a shell panel, `white-space: pre-wrap`, in `body`, navy on shell (13.04:1). The **emoji are part of the text**, not decorative SVG, and screen readers read the text as it will be pasted.
- It is **selectable as one block** (`user-select: all`, one tap selects the whole card). This is the fallback when the clipboard fails (for example over plain HTTP on a phone): the copy text then tells the player to select the card and copy it.
- After a successful copy, the word "Copied" appears beside the button as visible text, and the same word is announced through the app's single status region; it clears on the next action. No toast animation.

## Motion

Calm app motion: things settle, they don't bounce. Only `transform` and `opacity` animate (plus the clue underline's `text-decoration-color`).

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 100ms | button press scale |
| `--dur-state` | 180ms | hover, ring appearing, colour/state changes |
| `--dur-sheet` | 220ms | move sheet and banner entering |
| `--dur-exit` | 160ms | anything leaving (exits are faster than entrances) |
| `--dur-reveal` | 280ms | a clue revealed after a proven mark; Clem's expression change |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | arrivals |
| `--ease-in` | `cubic-bezier(0.55, 0, 1, 0.45)` | departures |
| `--move-reveal` | 6px | distance a revealed clue slides up while fading in |

- **The one authored moment:** a proven mark lands (glyph scales from 0.8 to 1 over `--dur-state`), then the person's clue slides 6px up and fades in over `--dur-reveal`. That's it. Clem's reactions are expression swaps (crossfade), never motion across the screen.
- **Banner** ("Today's case is ready"): it takes the case line's slot (Layout, region 2). It enters with an 8px slide down plus fade over `--dur-sheet` / `--ease-out`, and leaves with a fade over `--dur-exit` / `--ease-in`.
- **Dialogs** (Settings, How to play): enter with a fade plus 8px rise over `--dur-sheet` / `--ease-out` while the scrim fades in; leave with a fade over `--dur-exit` / `--ease-in`.
- No looping animation anywhere, no parallax, no confetti, no shake.
- **Reduce motion collapses everything.** When `[data-motion="reduce"]` is set (the setting is on OR `prefers-reduced-motion: reduce` matches), every `--dur-*` token becomes `0ms` and every `animation` and `transition` is `none`. Each moment's end state is its designed still: the mark is simply there, the clue is simply in the list.

## Accessibility (D17, binding)

Folded in from `ui-ux-pro-max` (priority 1–2 rules) and the project's decisions:
- Contrast: all text ≥ 4.5:1 (tables above), UI boundaries and focus ≥ 3:1. High contrast clears 7:1 on all text.
- Nothing by colour alone (named rules in Colors).
- Targets ≥ 44×44 CSS px with ≥ 8px spacing; `touch-action: manipulation` on the board and buttons.
- Visible focus on every focusable element; focus is never obscured by the sheet, the action bar or the banner (scroll or place the sheet so the focused token stays visible).
- Keyboard: Tab or arrow keys between people (arrows follow drawn links), **H**, **F**, **?**, **Enter/Space** opens the sheet, **Escape** closes it; tab order follows visual order.
- Headings in order (`h1` Whelkwise, then `h2` per region/dialog). Decorative SVG (`aria-hidden`), meaningful SVG labelled. Icons beside visible words are hidden from the accessibility tree.
- **One status region for the whole app.** A single visually hidden `role="status"` element (`aria-live="polite"`, `aria-atomic="true"`) at the app root announces every status change, as complete phrases: "Not proven yet", Clem's lines (hints, Why not?, "Oh, that's useful.", the solved line), moves left after a mark, "Copied", and "Today's case is ready". No other element is a live region; visible text (the strip, "Copied", the sheet's "Not proven yet") is plain DOM. Writing the same text twice in a row re-announces it by clearing the region first.
- Never disable zoom; `viewport-fit=cover` with safe-area padding. Feedback within 100ms of a tap.
- Help stays in the same place on every screen (the header's "How to play").
- **High contrast follows the system too:** `data-contrast="high"` is set when the setting is on OR `prefers-contrast: more` matches, and updates on media change (the same pattern as reduce motion).
- **Forced colours** (`forced-colors: active`, e.g. Windows contrast themes): rings, the scope stripe and mark glyphs use system colours (`CanvasText` for edges, glyphs and the stripe; `Highlight` for focus and the selected token's fill, with `HighlightText` for its glyph), so no state disappears when the browser replaces the palette.

## Token implementation

`src/app.css` defines these as custom properties on `:root`, with the overrides shown. Components use only the semantic names, never raw hex.

```css
:root {
  /* colour, semantic */
  --color-ground: #F6E7C8;      /* sand */
  --color-surface: #FBF4E4;     /* shell */
  --color-sunk: #EBD5A9;        /* wet sand */
  --color-ink: #1E2A44;         /* navy */
  --color-ink-muted: #4A5670;
  --color-ink-hover: #2A3858;
  --color-accent: #E8603C;      /* coral: graphics only */
  --color-accent-ink: #9A3818;  /* coral, text-safe */
  --color-sea: #A9D3DC;
  --color-sea-ink: #1F5468;
  --color-bar: #1E2A44;
  --color-on-bar: #F6E7C8;
  --color-on-primary: #F6E7C8;
  --color-focus: #1E2A44;
  --color-focus-on-bar: #F6E7C8;
  --color-scrim: rgb(30 42 68 / 0.45);
  /* type */
  --font-display: 'Bricolage Grotesque Variable', 'Atkinson Hyperlegible Next Variable', system-ui, sans-serif;
  --font-text: 'Atkinson Hyperlegible Next Variable', system-ui, sans-serif;
  --text-display: 1.75rem; --text-heading: 1.5rem; --text-title: 1.25rem;
  --text-clue: 1.125rem; --text-body: 1rem; --text-small: 0.875rem;
  --text-map-label: 0.875rem; --text-map-mark: 0.8125rem;
  /* space */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-7: 32px; --space-8: 48px;
  /* shape */
  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 14px; --radius-round: 50%;
  --border-control: 2px;
  /* size */
  --target-min: 44px; --target-gap: 8px; --token-size: 44px;
  --token-spacing-min: 56px; --hit-gap-min: 8px;
  --board-min-height: 360px; --screen-min-height: 660px; --clue-panel-min-rows: 2;
  --strip-height: 0px; /* set from the measured strip while it is open */
  --header-height: 56px; --bar-height: 64px; --mark-button-height: 56px;
  /* focus and rings */
  --focus-width: 3px; --focus-offset: 2px;
  /* board rings, radii from the token centre (token r = 22px) */
  --board-select-fill-r: 19px; /* 1px sand keyline from 19 to 20 */
  --board-scope-r-inner: 20px; --board-scope-r-outer: 24px;
  --board-focus-r-inner: 25px; --board-focus-r-outer: 28px;
  /* elevation */
  --elev-1: 0 10px 28px -6px rgb(30 42 68 / 0.28), 0 2px 6px rgb(30 42 68 / 0.12);
  --elev-2: 0 18px 48px -8px rgb(30 42 68 / 0.35);
  /* motion */
  --dur-press: 100ms; --dur-state: 180ms; --dur-sheet: 220ms;
  --dur-exit: 160ms; --dur-reveal: 280ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in: cubic-bezier(0.55, 0, 1, 0.45);
  --move-reveal: 6px;
  /* layers */
  --z-board: 1; --z-header: 10; --z-bar: 20; --z-sheet: 30; --z-dialog: 50;
}

[data-contrast="high"] {
  --color-ground: #FFFFFF;
  --color-surface: #FFFFFF;
  --color-sunk: #F0F0F0;
  --color-ink: #0A1222;
  --color-ink-muted: #2B3550;
  --color-ink-hover: #1E2A44;
  --color-accent-ink: #7A2A0F;
  --color-sea: #CFE7EE;
  --color-sea-ink: #0A1222;
  --color-bar: #0A1222;
  --color-on-bar: #FFFFFF;
  --color-on-primary: #FFFFFF;
  --color-focus: #0A1222;
  --color-focus-on-bar: #FFFFFF;
  --border-control: 2px;
  --focus-width: 4px;
  --elev-1: none;
  --elev-2: none;
}

[data-motion="reduce"] {
  --dur-press: 0ms; --dur-state: 0ms; --dur-sheet: 0ms;
  --dur-exit: 0ms; --dur-reveal: 0ms; --move-reveal: 0px;
}
[data-motion="reduce"] *,
[data-motion="reduce"] *::before,
[data-motion="reduce"] *::after {
  animation: none !important;
  transition: none !important;
}
```

In high contrast, surfaces that lost their shadow (`--elev-* : none`) get `border: var(--border-control) solid var(--color-ink)`.

```css
@media (forced-colors: active) {
  :root {
    --color-ink: CanvasText;
    --color-accent: Canvas; /* the stripe becomes CanvasText dashes with Canvas gaps */
    --color-focus: Highlight;
    --color-focus-on-bar: Highlight;
  }
  .token-selected { fill: Highlight; }
  .token-selected .mark-glyph { fill: HighlightText; stroke: HighlightText; }
}
```

(The class names are illustrative; the Board task names its own.)

## Do's and Don'ts

### Do:
- Keep the sea at the top of every board, including the tutorial.
- Draw links as the physical thing they stand for.
- Show every mark as shape plus word, in ink.
- Use the deckchair stripe for clue scope, and only for clue scope.
- Theme browser surfaces too: `::selection` in sea with navy text, `accent-color` navy, `caret-color` navy, focus rings from the tokens.
- Keep the Board fit test (Layout > Board fit, rule 6) green: every map in `engine/maps/` at 390×664 and 390×844.

### Don't:
- Don't build a grid of cards with emoji faces (Clues by Sam), or use noir portraits, dark detective palettes or magnifying glasses (Murdle).
- Don't use red/green, ✓/✗, crossed fingers, a shake, or any "wrong" signal for a blocked move or a Fiddler mark.
- Don't put coral text on sand or shell, or let coral be the only edge of a shape.
- Don't use gradients, glass, grain, sketch-style SVG scenes, or confetti.
- Don't let Clem or his speech strip cover the board.
- Don't add a kicker/eyebrow label above headings, or section numbers.
- Don't load fonts or scripts from a CDN.
