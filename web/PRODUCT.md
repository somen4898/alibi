# Product

<!-- impeccable:product-schema 1 -->

> Written by `impeccable init` on 2026-12-10. The user delegated all product decisions, so there was no live interview: every fact below is taken from approved project documents (`docs/vision.md`, `docs/decisions.md`, the Whelk Bay setting design and the web MVP design). Facts that are still open are marked **Open**. Nothing here is invented.

## Platform

web

## Users

- **Primary:** adults and older teens who already play a daily word or logic game (Wordle, Connections, Clues by Sam), usually on a phone, one-handed, over a cup of tea. About ten minutes a day.
- **British first, readable anywhere.** A player abroad must be able to read every clue without a glossary. Britishisms live in flavour lines and Clem's voice; clue text stays plain.
- **This phase:** the builders and a first wave of playtesters on localhost (and phones over the local network). The launch goal after that is 100 strangers finishing a case.
- **Job:** "Give me one fair puzzle today that I can finish by thinking, that teaches me when I'm stuck, and that I can brag about without spoiling it."

## Product Purpose

Whelkwise is a free daily deduction puzzle in the browser. Each day there is one case, the same for everyone, set in **Whelk Bay**, a cheerful British seaside resort in high summer. Somebody has been fiddling things (the donkey derby, the sandcastle judging). The player works out who is a **Fiddler** and who is **Honest**, using clues the residents give. Every case is solvable by logic alone; a solver verifies it before release.

Success means a player finishes today's case, understands every step, shares a spoiler-free result, and comes back tomorrow. (Retention can't be measured until a backend exists; this phase is playtest-driven.)

## Positioning

The field is full of plain clones. Whelkwise competes on **clarity, teaching and character**, not on fairness alone (fairness is now expected):

- **Clear:** tapping a clue lights up who it covers on the board; "neighbour" is a line you can see.
- **Explaining:** a move that isn't provable yet says "Not proven yet" and offers "Why not?" instead of an opaque refusal. Hints come in three steps, each with a reason, never the bare answer. A replay after solving shows the logic.
- **Character:** Clem, a wry shore crab in a knotted hanky, is the hint system. He never nags, never interrupts, never guilt-trips.
- **Original:** our own setting, cast, clue wording and look. No grid of emoji-faced cards (Clues by Sam), no noir portraits (Murdle).

## Operating Context

- Played on a phone in portrait (design target 390×844 CSS px), often one-handed; also on desktop with a keyboard.
- One case per day, released at midnight UK time (`Europe/London`). Today's case and yesterday's ("Catch-up") are playable. A warm-up (the most recent Monday case) is offered to new players before a hard day.
- Difficulty rises through the week: Monday Easy (Beach Huts, 10 people) to Sunday Fiendish (Bank Holiday Seafront, 20 people). Each weekday has its own map.
- Screens this phase: **Today's case** (header, board, clue panel, "Ask Clem", moves left), **Solved** (Clem's line, rank, share card, streak, "Show me how" replay, countdown), **How to play** (an interactive 6-person tutorial case with captions), **Settings** (high contrast, reduce motion, export/import, playtest log, reset).
- The result is shared as plain text in group chats: title, case number, weekday and difficulty, rank with emoji and word, time, hints, "not proven yet" count, streak. No square grid.

## Capabilities and Constraints

- **Stack (existing):** Vite + Svelte 5 single-page app in `web/`, board drawn as inline SVG; the TypeScript engine runs in the browser. No backend, no accounts, no analytics.
- **Localhost only this phase.** Only same-origin requests for case and map JSON. No CDN fonts or scripts; a webfont must be a pinned, locally bundled `@fontsource*` package.
- **Storage:** `localStorage` with export/import; the streak is computed from results by date, never stored, with one forgiven missed date per UK calendar month.
- **Terminology (binding):** statuses are **Honest** and **Fiddler** (never "innocent", "guilty" or "straight" in the UI). Fixed strings: "Not proven yet", "Why not?", "Sorted!", "Ask Clem", "Catch-up", "Today's case is ready", "Tomorrow's case lands at midnight UK time." A whole-word banned list covers grim words (murder, police, crime…) plus "mistake" and "wrong".
- **Marks:** Honest is an **outlined circle**, Fiddler a **filled diamond**, each always shown with its word. Never ✓, ✗ or crossed fingers. Everyone tells the truth, fiddlers included, so the Fiddler mark must not read as "wrong" or "lying".
- **Board convention:** the sea is at the top of the screen. Every neighbour link is drawn as the physical thing it is (a shared wall, a path, a gangplank).
- **Fairness contract:** a provable mark can never be wrong, so there is no undo. A blocked move reveals nothing about right or wrong.
- **Not built this phase:** landing page, PWA/install tip, deploy, analytics, Clem expressions 5–8, high-contrast share card, pencil/notes mode.

## Brand Commitments

- **Name:** Whelkwise (game), Whelk Bay (place), Clem the crab (mascot). Trademark search still **Open** before any public launch.
- **Tone:** a sunny postcard, not a saucy one. Warm, a bit cheeky, gently daft. No innuendo, no jokes about regions, accents, class or bodies. Nobody gets hurt or arrested.
- **Clem:** wry, unflappable, sideways; on the player's side and quietly pleased when they get there. A shore crab, not a fiddler crab (and a little touchy about it). Speaks only when asked, plus: the at-most-once "Oh, that's useful.", the shrug on a blocked move, the solved line, and tutorial captions. Never marks for the player, never covers the board, never plays sound. Four expressions this phase: watching, pondering, shrug, solved. Hand-made SVG.
- **Clem's palette (binding, from the setting design's visual brief):** shell coral `#E8603C`, underside and hanky sand `#F6E7C8`, outline and eyes deep-sea navy `#1E2A44`. Must read at 24px by silhouette alone.
- **Share card ranks:** 🪣 Paddler, 🐚 Rock Pooler, 🦀 Beachcomber, 🎡 Pier Perfect. Words beside every emoji; no legend needed.

## Evidence on Hand

- Research: `docs/research/01-inspirations.md` (Clues by Sam and Murdle, player complaints), `02-competitive-field.md` (field, legal limits on look-and-feel), `03-retention-polish-mascot.md` (retention, polish, mascots, accessibility), `05-frontend-stack.md`, `06-setting-concepts.md`.
- Specs: `docs/superpowers/specs/2026-12-10-whelk-bay-setting-design.md`, `docs/superpowers/specs/2026-12-10-web-mvp-design.md`; decisions in `docs/decisions.md`.
- Committed content: cases in `cases/`, maps in `engine/maps/`, the tutorial map `tutorial-6`.
- **Absent, do not fabricate:** player counts, testimonials, press, retention figures, Clem's final art, any deployed URL.

## Product Principles

1. **Comprehension over decoration.** Polish goes where it helps a player understand a clue or feel a deduction click; no evidence says chrome keeps players.
2. **Never imply a guess.** Nothing shown before a move is provable may hint at right or wrong; "Not proven yet" is information, not a penalty.
3. **Kind, never needy.** No guilt, no nagging, no streak shaming; Clem helps only when asked.
4. **One fair case, one thumb, one screen.** The board, clues and actions fit a phone without the player hunting.
5. **Original in every visible detail.** Mechanics are shared; the look, words and characters are ours.

## Accessibility & Inclusion

Decision D17, binding:

- Nothing is shown by colour alone (marks are shapes plus words; highlights carry a non-colour cue too).
- Every interactive target is at least 44×44 CSS px at a 390×844 viewport.
- Fully playable by keyboard: Tab or arrow keys between people, **H** Honest, **F** Fiddler, **?** hint, **Enter/Space** opens the move sheet, **Escape** closes it.
- Reduce motion is honoured from the system media query OR the in-app setting.
- A high-contrast setting.
- Text contrast at least WCAG AA; axe finds no violations; Svelte a11y warnings fail the build.
- Inclusive cast; "straight" is never a status word.
