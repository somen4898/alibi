# Shared interfaces: engine (Whelk Bay plan) to web (MVP plan)

Both plans must use exactly these names and types. The engine plan **produces** them and the web plan **consumes** them.

## Status values stay internal
`Status = "innocent" | "guilty"` is **unchanged** in the engine. "Honest" and "Fiddler" are wording only:
- in clue text (`text.ts`)
- in the UI (`web/src/copy/`)
- in `VOCAB` (below)

Case JSON keeps `innocent`/`guilty`.

## MapDef additions (engine/src/map.ts)
`RawMap` gains optional `groupLabels?: Record<string, string>` and `lineLabels?: Record<string, string>`. These are the display names for sentences like "among ___" and "along ___". A key with no label shows the raw key.

`MapDef` gains:
- `layout: { id: string; x: number; y: number; label?: string }[]`, indexed by position, for drawing
- `links: [number, number][]`, each link listed once with a lower index first, for drawing
- `groupLabels: Record<string, string>` and `lineLabels: Record<string, string>`, filled in for every key, with the key itself as the fallback

## Case loading (engine/src/case.ts)
`compileCase(c: CaseFile, map: MapDef): { roster: Roster; logic: Map<number, Compiled>; start: Knowledge }`
- `logic` holds clues by position, leaving out flavour clues.
- `start` uses the answer status of the case's start positions.

`verifyCase` and `generate.ts` must use `compileCase` (no inline copies).

## Setting data (engine/src/whelk-bay.ts; replaces placeholder-cast.ts)
- `VOCAB = { innocent: { one: "honest", many: "honest", label: "Honest" }, guilty: { one: "fiddler", many: "fiddlers", label: "Fiddler" } }` as const
- `ROLES: readonly { id: string; one: string; many: string; emoji: string }[]` (8 roles)
- `NAMES: readonly string[]` (60+)
- `FLAVOUR: readonly string[]` (40+)
- `BANNED_EVERYWHERE: readonly string[]` and `BANNED_IN_FLAVOUR: readonly string[]`
- `findBanned(text: string, words: readonly string[]): string[]`: a whole-word, case-insensitive match that returns the words found

## Text (engine/src/text.ts)
- `renderClue(clue, map, roster, rng, speaker?: number): string`
- `neighbours:<speaker>` renders as "my neighbours" in every kind.
- First-person variants are used when the clue is about the speaker.
- Group and line names come from `map.groupLabels` and `map.lineLabels`.

## Public entry point (engine/src/index.ts)
The web app imports **only** from here.

It re-exports:
- **Map:** `parseMap`, `RawMap`, `MapDef`
- **Case loading:** `CaseFile`, `compileCase`
- **Engine types:** `Status`, `Knowledge`, `Compiled`, `Roster`
- **Move checks:** `isProvable`, `counterexample`, `analyse`, `provable`
- **Hints and replay:** `easiestStep`, `hint`, `Hint`, `Step`, `replay`
- **Difficulty:** `Label`, `labelForWeekday`
- **Setting data:** `VOCAB`, `ROLES`, `BANNED_EVERYWHERE`, `BANNED_IN_FLAVOUR`, `findBanned`

## Content files the web app reads
- `engine/maps/beach-huts-10.json`
- `engine/maps/tutorial-6.json`
- `cases/tutorial.json` (hand-made; passes `check`)
- `cases/<YYYY-MM-DD>.json`, regenerated with Whelk Bay text after the engine core lands

Maps 2–7 arrive later. The web app must work with any map file that follows the format.
