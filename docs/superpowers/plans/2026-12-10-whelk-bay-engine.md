# Whelk Bay Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the case engine its Whelk Bay setting: a public entry point with `compileCase`, drawable and labelled maps, the real cast and wording with first-person clues, flavour lines that never repeat within a case, a hand-made tutorial, the seven weekday maps, and a regenerated week of cases.

**Architecture:**
- **Part 1 (Tasks 1–9) runs first.** The web plan waits on it. It adds `compileCase` and `engine/src/index.ts`, extends `MapDef`, adds `engine/src/whelk-bay.ts`, rewrites `text.ts`, ships `beach-huts-10` and `tutorial-6`, writes `cases/tutorial.json`, and regenerates 2026-12-14..20 on `beach-huts-10`.
- **Part 2 (Tasks 10–17) runs after the web plan.** It adds an `accept-map` command, then maps 2–7 (one task each, each gated by the acceptance rule), then the weekday→map schedule in `generate` and a final regeneration of the week.
- Logic, clue kinds, the case-file format and `Status` are unchanged. Only wording, map metadata, setting data and plumbing change.

**Tech Stack:** Node 26 (runs `.ts` by type stripping), TypeScript 7.0.2 (type-check only), Vitest 5.1.2, fast-check 4.11.0. Unchanged from the engine plan.

**Spec**, in this precedence (a higher one wins on conflict):
1. `docs/decisions.md`, section "Opus review (2026-12-10) and resulting changes"
2. `docs/superpowers/plans/2026-12-10-shared-interfaces.md` (binding contract: names and types verbatim)
3. `docs/superpowers/specs/2026-12-10-whelk-bay-setting-design.md`, including "Settled after review"
4. `docs/superpowers/specs/2026-12-09-case-engine-design.md`

Style and precision reference: `docs/superpowers/plans/2026-12-09-case-engine.md`.

## Global Constraints

- All engine code lives in `engine/`. No runtime dependencies; every package is a devDependency. Run commands from `engine/`: tests `npx vitest run`, typecheck `npx tsc -p .`.
- `tsconfig.json` keeps `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `noEmit`. Imports use `.ts` extensions. No `enum`, `namespace` or constructor parameter properties; use string-literal unions and `as const`.
- **Strict TDD:** in every task the first file written is the test file, and it is run and seen to fail before any implementation is written.
- `engine/src` stays browser-safe: no `node:` imports, `require(` or `process.` (guarded by `test/browser-safe.test.ts`). File reading lives in `cli/`, `bench/` and `test/` only.
- A map has at most **20 positions**.
- Generation is deterministic: the same seed and inputs give a byte-identical case JSON.
- The verifier is never loosened to make a case or a map pass.
- **`Status` stays `"innocent" | "guilty"`** in types, case JSON and code. Player-facing text says only **Honest / Fiddler** (via `VOCAB` and `text.ts`). Rendered text never contains "innocent", "guilty" or "straight".
- British English in all copy and comments ("neighbours", "colour", "café").
- `BANNED_EVERYWHERE` words never appear in clue text, flavour lines or UI copy. `BANNED_IN_FLAVOUR` words and digits never appear in flavour lines. Matching is whole-word and case-insensitive (`findBanned`), so "row" does not flag "borrow".
- Clue templates stay plain. Position `label`s are art captions and never appear in clue text. Group and line display names come only from `map.groupLabels` / `map.lineLabels`.
- Use the shared-interface names verbatim: `compileCase`, `layout`, `links`, `groupLabels`, `lineLabels`, `VOCAB`, `ROLES`, `NAMES`, `FLAVOUR`, `BANNED_EVERYWHERE`, `BANNED_IN_FLAVOUR`, `findBanned`, `renderClue(clue, map, roster, rng, speaker?)`. The web app imports only from `engine/src/index.ts`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Banned-word matching at punctuation and accents.** "café", "Wits' End", "B&B", "front-row", "Pearl's" and a capitalised "Row" must match; "borrow" must not; regex metacharacters in a word (`&`, `'`, `-`) must not break the pattern. *(Task 4 test)*
2. **A raw map that lists a link twice or reversed.** `links` must list each link once, lower index first, sorted, never a self-link; `layout` keeps `label` only where the file gives one. *(Task 2 test)*
3. **The speaker inside a group or at the far end of a line.** `neighbours:<speaker>` must render "my neighbours" in every kind, capitalised at sentence start ("My neighbours have more…"); a `between` clue whose speaker is `to` (not `from`) must still say "between me and {from's name}". *(Task 5 test)*
4. **A flavour list shorter than the map.** `generateCase` must throw `GenerationError` up front, never repeat a line or emit `undefined`. *(Task 6 test)*
5. **A bad case file handed to `compileCase`** (unknown group, person out of range). It must throw a `ClueError` naming the clue id, and `verifyCase` must report it as a problem, not crash. *(Task 1 test)*

---

## Rulings on spec conflicts

These are decided here so no task has to:

- **Map display names:** the contract's optional `groupLabels` / `lineLabels` replace the setting doc's `display` object (§8.1). A missing label falls back to the raw key. Validation checks only labels that are present. A test requires every key of every Whelk Bay map to be labelled.
- **Label word count:** the setting doc's "≤ 5 words" rule is not enforced; its own labels ("the boats by the harbour mouth", "the pitches under the big wheel") break it. Validation enforces: group label `^the [a-z]`, no digits; line label `the … from … to …`, no digits.
- **Banned lists:** two lists (decisions D20) replace the setting doc's single `BANNED_WORDS`. Digits are checked by `/\d/` beside `findBanned`, since whole-word matching cannot express "any digit".
- **"Every map position label and group noun"** means: each position `label` (lowercased, leading "the " dropped, matched as a phrase), every word of every group and line label except the stop words `the a an of by on in at to from under and`, and both forms of every role. `BANNED_IN_FLAVOUR` is a static list; a test derives these words from the map files and fails if any is missing, so each new map must extend the list.
- **`VOCAB` vs clue nouns:** `VOCAB` is the contract's verbatim object (`innocent.one = "honest"`). Clue nouns are built from it in `text.ts`: fiddler / fiddlers, honest person / honest people; predicates "a fiddler" / "honest".
- **Role ids:** `ROLES[].id` is kebab-case (`ice-cream-seller`); the case file stores the id; text uses `many`, falling back to `pluralise(id)` for non-Whelk ids in old test rosters.
- **`SCHEDULE`** (setting §8.3) lives in `whelk-bay.ts` for the CLI, and is not re-exported from `index.ts` (not in the contract).
- **Tutorial:** `tutorial-6` (decisions), not an 8-hut cut-down.
- **Part 1 week:** all seven days use `beach-huts-10`. It is the only labelled Whelk Bay map in Part 1, so the web plan gets real Whelk Bay text and a drawable labelled board every day; `rect-5x4` has digit keys ("row 1") that break the display-name rule. A probe on 2026-12-10 with the Whelk Bay cast against the current generator hit every label on `beach-huts-10` within 200 attempts (Sat Expert 71, Sun Fiendish 79, each < 1 s). Fallback: a date that fails on `beach-huts-10` uses `rect-5x4` and is reported.
- **Acceptance seeds:** "8 consecutive date seeds" means the first 8 dates with the map's weekday on or after 2026-12-14. **Tuning:** each round changes the next lever in order (groups, then links, then size ±2); a third round is not allowed, so weekday reassignment is always escalated to the user with the numbers.
- **Flavour copy:** 11 of the setting doc's 44 lines collide with map words of maps 1–7. They are rewritten once in Part 1 (Task 4) so Part 2 only extends the banned list.

## File Structure

```
engine/
  src/
    case.ts        + compileCase; verifyCase uses it
    generate.ts    uses verifyCase/compileCase only; GenerateOptions gains flavour; passes speaker to renderClue
    map.ts         + RawMap.groupLabels/lineLabels; MapDef.layout/links/groupLabels/lineLabels; label validation
    text.ts        Whelk Bay templates, first-person variants, display names
    whelk-bay.ts   NEW: VOCAB, ROLES, NAMES, FLAVOUR, BANNED_*, findBanned (+ SCHEDULE in Part 2)
    index.ts       NEW: public entry point for the web app
    placeholder-cast.ts   DELETED
  maps/            + beach-huts-10.json, tutorial-6.json (Part 1); + six maps (Part 2)
  cli/alibi.ts     Whelk Bay cast and flavour; + accept-map; generate --maps (Part 2)
  test/
    maps.ts        NEW helper: rawMaps(), whelkBayMaps()
    case.test.ts, whelk-bay.test.ts, index.test.ts, tutorial.test.ts   NEW
    map.test.ts, text.test.ts, generate.test.ts, cases.test.ts, cli.test.ts   modified
    fixtures/maps/ + label-unknown-key.json, label-bad-group.json, label-bad-line.json, position-no-coords.json, labelled.json
cases/             tutorial.json (new), 2026-12-14..20.json (regenerated twice)
```

---

# Part 1: core (the web plan waits on this)

### Task 1: `compileCase`; `verifyCase` and `generate` use it

**Files:**
- Create: `engine/test/case.test.ts`
- Modify: `engine/src/case.ts`, `engine/src/generate.ts:130-157` (the tail of `attempt`)

**Interfaces:**
- Consumes: `compileClue`, `ClueError`, `Roster`, `Compiled` (`clue.ts`); `Knowledge` (`check.ts`); `maskOf` (`bits.ts`).
- Produces: `compileCase(c: CaseFile, map: MapDef): { roster: Roster; logic: Map<number, Compiled>; start: Knowledge }` in `case.ts`.
  - `roster[p.pos] = { name, role }` for each person, whatever their order in the file.
  - `logic`: every non-flavour clue, keyed by numeric id, inserted in ascending numeric order.
  - `start = { known: maskOf(c.start), guilty: (c.answer & known) >>> 0 }`.
  - A clue that fails to compile throws `ClueError` with message `clue ${id} does not compile: ${original message}`.

- [ ] **Step 1: Write failing tests** in `engine/test/case.test.ts`. Fixture: `generateCase` on `round-table-10`, target `"Easy"`, seed `"t"`, with the placeholder cast (Task 4 switches it).
  - `roster` deep-equals `c.people` mapped to `{ name, role }` by `pos`; it is the same when `c.people` is reversed in the input.
  - `[...logic.keys()]` equals the non-flavour clue ids as ascending numbers; no flavour id is present.
  - For each id, `logic.get(id).scope === maskOf(c.clues[id].scope)` and `logic.get(id).test(c.answer) === true`.
  - `start.known === maskOf(c.start)` and `start.guilty === (c.answer & start.known) >>> 0`.
  - Review Focus 5: replace one logic clue with `{ kind: "countInGroup", group: "nope", status: "guilty", n: 0, text: "x", scope: [] }` → `compileCase` throws `ClueError` whose message contains `clue <id>` and `nope`; `verifyCase` returns `ok: false` with a problem containing `clue <id> does not compile`, and does not throw. Same for `person: 99` on a `countNeighbours` clue.

- [ ] **Step 2: Run** `npx vitest run test/case.test.ts`. Expected: FAIL (`compileCase` is not exported).

- [ ] **Step 3: Implement `compileCase` in `engine/src/case.ts`, and make `verifyCase` use it.** `verifyCase` calls `compileCase` in a `try`; on throw it returns `{ ok: false, problems: [message], label: c.difficulty.label, metrics: c.difficulty.metrics }`. It keeps its existing checks (each logic clue true for the answer, stored scope equals compiled scope, a flavour clue's stored scope is `[]`, exactly one answer from `start`, replay completes, stored label equals recomputed) and no longer builds its own roster or logic map.

- [ ] **Step 4: Make `generate.ts` keep no copy of that logic.** In `attempt`, build the `CaseFile` (rendered text and stored scope as now) with `difficulty: { label: target, metrics: <any placeholder Metrics> }`, call `verifyCase(c, map)`, and return `v.ok ? { ...c, difficulty: { label: target, metrics: v.metrics } } : null`. Delete the inline `logic` map, the `replay`/`rate` calls and their now-unused imports. The rng draw order is unchanged, so output must stay byte-identical.

- [ ] **Step 5: Run the full suite and typecheck.** `npx vitest run && npx tsc -p .` Expected: PASS, tsc exit 0.

- [ ] **Step 6: Prove the refactor changed no output.** `node cli/alibi.ts generate --from 2026-12-14 --days 7 --map maps/rect-5x4.json --out /tmp/whelk-t1 && diff -r /tmp/whelk-t1 ../cases && echo IDENTICAL`. Expected: `IDENTICAL` (this held before the refactor on 2026-12-10).

- [ ] **Step 7: Commit** `refactor(engine): compileCase shared by verifyCase and the generator`.

---

### Task 2: `MapDef` layout, links and display labels

**Files:**
- Create: `engine/test/fixtures/maps/labelled.json`, `label-unknown-key.json`, `label-bad-group.json`, `label-bad-line.json`, `position-no-coords.json`
- Modify: `engine/test/map.test.ts`, `engine/src/map.ts`

**Interfaces:**
- Produces (in `map.ts`):
  - `RawMap` gains `groupLabels?: Record<string, string>; lineLabels?: Record<string, string>`.
  - `MapDef` gains `layout: { id: string; x: number; y: number; label?: string }[]` (indexed by position; `label` only when the file gives one), `links: [number, number][]` (each link once, `a < b`, sorted by `a` then `b`), `groupLabels: Record<string, string>` and `lineLabels: Record<string, string>` (one entry per group / line key; value is the file's label or the key itself).
  - New `validateMap` problems (exact substrings the tests match):
    - `position "<id>" needs numeric x and y` (x or y missing or not a finite number)
    - `groupLabels must be an object of strings` / `lineLabels must be an object of strings`
    - `group label for unknown group "<key>"` / `line label for unknown line "<key>"`
    - `group label "<value>" must be "the " plus a lowercase word, with no digits` (must match `/^the [a-z][^\d]*$/`)
    - `line label "<value>" must read "the <route> from <A> to <B>", with no digits` (must match `/^the [a-z][^\d]* from [^\d]+ to [^\d]+$/`)

- [ ] **Step 1: Write the fixtures.** `labelled.json`: id `"labelled"`; positions `a (0,0,label "Shellsea")`, `b (1,0)`, `c (2,0)`; neighbours `["a","b"], ["b","a"], ["c","b"]`; groups `{ "ends": ["a","c"], "mid": ["b"] }`; lines `{ "walk": ["a","b","c"] }`; `groupLabels: { "ends": "the end huts" }`; `lineLabels: { "walk": "the walk from the slipway to the café" }`. Each rejection fixture is `labelled.json` with one fault: `label-unknown-key.json` adds `groupLabels.nope`; `label-bad-group.json` sets `ends` to `"End huts 2"`; `label-bad-line.json` sets `walk` to `"the walk"`; `position-no-coords.json` drops `y` from `c`.

- [ ] **Step 2: Write failing tests** in `engine/test/map.test.ts`:
  - `labelled`: `layout` deep-equals `[{ id: "a", x: 0, y: 0, label: "Shellsea" }, { id: "b", x: 1, y: 0 }, { id: "c", x: 2, y: 0 }]` and `"label" in layout[1]` is false; `links` deep-equals `[[0, 1], [1, 2]]` (Review Focus 2); `groupLabels` deep-equals `{ ends: "the end huts", mid: "mid" }`; `lineLabels` deep-equals `{ walk: "the walk from the slipway to the café" }`.
  - `rect.links` has length 55 and `round.links` length 15; for both, every pair has `a < b`, no pair repeats, and the list equals itself sorted.
  - `rect.groupLabels["row 1"] === "row 1"` (unlabelled maps fall back to keys).
  - Add the four rejection fixtures to the existing `cases` table with substrings `"unknown group"`, `'must be "the "'`, `"from <A> to <B>"`, `"numeric x and y"`.

- [ ] **Step 3: Run** `npx vitest run test/map.test.ts`. Expected: FAIL.

- [ ] **Step 4: Implement in `engine/src/map.ts`.** Validate as listed above; in `parseMap`, build `layout`, deduplicate `links` through a `Set` of `"a,b"` keys after ordering each pair, then sort; fill the label records with key fallback.

- [ ] **Step 5: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 6: Commit** `feat(engine): map layout, links and display labels`.

---

### Task 3: `beach-huts-10` and `tutorial-6` maps

**Files:**
- Create: `engine/test/maps.ts`, `engine/maps/beach-huts-10.json`, `engine/maps/tutorial-6.json`
- Modify: `engine/test/map.test.ts`

**Interfaces:**
- Consumes: `RawMap`, `parseMap`, `validateMap` (Task 2).
- Produces (test helper, `engine/test/maps.ts`, reads files with `node:fs`):
  - `TEST_MAP_IDS = ["rect-5x4", "round-table-10"] as const`
  - `rawMaps(): RawMap[]`: every `engine/maps/*.json`, sorted by file name
  - `whelkBayMaps(): RawMap[]`: `rawMaps()` minus `TEST_MAP_IDS`
- Produces map files the web plan reads: `beach-huts-10.json`, `tutorial-6.json`.

- [ ] **Step 1: Write failing tests** in `engine/test/map.test.ts` (import the helper):
  - Every file in `rawMaps()` has `validateMap(raw)` equal to `[]` (setting §8.5).
  - Every map in `whelkBayMaps()` labels every key: `Object.keys(raw.groups)` equals `Object.keys(raw.groupLabels ?? {})` as sorted lists, and the same for lines.
  - `beach-huts-10`: size 10, `links.length === 12`, `f1` and `f6` have one neighbour each, `groupLabels.striped === "the striped huts"`, `lineLabels["front-row"] === "the front row from the slipway to the café"`, `layout[6]` is `{ id: "b1", x: 1, y: 1, label: "Shellsea" }`.
  - `tutorial-6`: size 6, `links.length === 6`, `f2` and `f3` have three neighbours each, groups `front` (4) and `back` (2), line `front-row` = indices `[0, 1, 2, 3]`.

- [ ] **Step 2: Run** `npx vitest run test/map.test.ts`. Expected: FAIL (helper and files missing).

- [ ] **Step 3: Write `engine/test/maps.ts` and the two maps.**
  - `beach-huts-10.json`: exactly the setting doc's §3 example JSON, except that its `display` object becomes `groupLabels` (`front`, `back`, `slipway-end`, `cafe-end`, `striped`) and `lineLabels` (`front-row`, `back-row`) with the same values.
  - `tutorial-6.json`:
    - positions `f1 (0,0,"Dunroamin")`, `f2 (1,0,"Sea View")`, `f3 (2,0,"The Limpet")`, `f4 (3,0,"Puffin")`, `b1 (1,1,"Shellsea")`, `b2 (2,1,"The Nook")`
    - neighbours `f1–f2, f2–f3, f3–f4, b1–b2, f2–b1, f3–b2`
    - groups `front: [f1,f2,f3,f4]`, `back: [b1,b2]`; lines `front-row: [f1,f2,f3,f4]`
    - `groupLabels: { front: "the front-row huts", back: "the back-row huts" }`, `lineLabels: { "front-row": "the front row from the slipway to the café" }`

- [ ] **Step 4: Run** the full suite, typecheck, and `node cli/alibi.ts check-map maps/beach-huts-10.json && node cli/alibi.ts check-map maps/tutorial-6.json`. Expected: PASS, `ok` twice.

- [ ] **Step 5: Commit** `feat(engine): beach-huts-10 and tutorial-6 maps`.

---

### Task 4: Whelk Bay setting data (replaces `placeholder-cast.ts`)

**Files:**
- Create: `engine/test/whelk-bay.test.ts`, `engine/src/whelk-bay.ts`
- Modify: `engine/src/generate.ts` (`GenerateOptions`), `engine/cli/alibi.ts`, `engine/test/generate.test.ts`, `engine/test/case.test.ts`
- Delete: `engine/src/placeholder-cast.ts`

**Interfaces:**
- Consumes: `whelkBayMaps()` (Task 3).
- Produces (`engine/src/whelk-bay.ts`):
  - `VOCAB = { innocent: { one: "honest", many: "honest", label: "Honest" }, guilty: { one: "fiddler", many: "fiddlers", label: "Fiddler" } } as const`
  - `ROLES: readonly { id: string; one: string; many: string; emoji: string }[]`, in this order: `ice-cream-seller` 🍦, `deckchair-attendant` 🏖️, `donkey-handler` 🫏, `fortune-teller` 🔮, `lifeguard` 🛟, `rock-maker` 🍭, `busker` 🎸, `shrimper` 🦐. `one` is the id with spaces; `many` is `one + "s"`.
  - `NAMES: readonly string[]`: the setting doc's §4 list of 69, verbatim and in order.
  - `FLAVOUR: readonly string[]`: the setting doc's §5 list of 44, in order, with these lines replaced (numbers are §5's):
    1 "I've had grit in my shoes since Easter." · 3 "Best view in Whelk Bay is from the top of the cliff path. Don't tell my mum." · 9 "Somebody's left a bucket on the bench. It's been there since lunch." · 16 "Kiss-me-quick hats are in again. Remember who told you." · 17 "There's a crab under the jetty that looks at me funny." · 21 "Mind the seaweed. It's like glass when the tide's out." · 22 "I've not sat down since breakfast." · 25 "Ask me about the old smugglers' caves. Go on. Nobody ever does." · 30 "There's a gull on the town hall roof who thinks he runs the place." · 33 "I'm only here for the crabbing, really." · 35 "Fish and chips taste better by the sea. That's science."
    (Checked on 2026-12-10 against the words of all seven planned maps: 44 unique lines, no hits.)
  - `BANNED_EVERYWHERE: readonly string[] = ["murder", "police", "arrest", "prison", "death", "crime", "innocent", "guilty", "straight", "mistake", "wrong"]`
  - `BANNED_IN_FLAVOUR: readonly string[]` = `BANNED_EVERYWHERE` + `honest, fiddle, fiddler, fiddlers, fiddled, fiddling, neighbour, neighbours, between, along, row, rows` + `NAMES` + every role's `one` and `many` + a module-private `MAP_WORDS`. For Part 1, `MAP_WORDS` = `dunroamin, sea view, limpet, bide-a-wee, sandy toes, puffin, shellsea, wits' end, nook, low tide, front-row, back-row, huts, slipway, café, striped, front, back`.
  - `findBanned(text: string, words: readonly string[]): string[]`: returns the entries of `words` (as given, in list order, each once) that occur in `text` as whole words, ignoring case. A word occurs when it is not preceded or followed by a letter or digit: pattern `(?<![\p{L}\p{N}])<escaped word>(?![\p{L}\p{N}])`, flags `iu`, with regex metacharacters escaped.
- `GenerateOptions.names` and `.roles` become `readonly string[]`. The CLI and tests pass `names: NAMES, roles: ROLES.map((r) => r.id)`.

- [ ] **Step 1: Write failing tests** in `engine/test/whelk-bay.test.ts`:
  - `VOCAB` deep-equals the object above.
  - `ROLES`: 8 entries; ids unique and match `/^[a-z]+(-[a-z]+)*$/`; `one === id.replaceAll("-", " ")`; `many === one + "s"`; emoji non-empty.
  - `NAMES`: length ≥ 60; unique; first three letters unique (case-insensitive); each matches `/^[A-Z][a-z]{1,6}$/`; none is `Sam`, `Honest`, `Rock` or `Crab`.
  - `FLAVOUR`: length ≥ 40; unique; every line has `findBanned(line, BANNED_IN_FLAVOUR)` equal to `[]` and does not match `/\d/`.
  - `BANNED_IN_FLAVOUR` contains every `BANNED_EVERYWHERE` word, every name, and every role's `one` and `many`.
  - **Map words are banned in flavour:** for each map in `whelkBayMaps()`, collect each position `label` (lowercased, leading `"the "` removed) and every word of every `groupLabels` / `lineLabels` value split on spaces, lowercased, minus the stop words `the a an of by on in at to from under and`. Assert the words missing from `BANNED_IN_FLAVOUR` (case-insensitive) equal `[]`, with the map id in the assertion message.
  - Review Focus 1, `findBanned`: `("Mind the café", ["café"])` → `["café"]`; `("Wits' End is shut", ["wits' end"])` → `["wits' end"]`; `("the B&B", ["b&b"])` → `["b&b"]`; `("the front-row huts", ["row"])` → `["row"]`; `("Row, row", ["row"])` → `["row"]`; `("borrow a bucket", ["row"])` → `[]`; `("Pearl's hat", ["Pearl"])` → `["Pearl"]`; `("Pearly", ["Pearl"])` → `[]`; `("a.b", ["a+b"])` → `[]` (no regex leak).

- [ ] **Step 2: Run** `npx vitest run test/whelk-bay.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `engine/src/whelk-bay.ts`.** Switch `cli/alibi.ts`, `test/generate.test.ts` and `test/case.test.ts` to `NAMES` / `ROLES` ids, make `GenerateOptions.names` / `.roles` readonly, delete the "placeholder cast" describe block in `generate.test.ts`, and delete `src/placeholder-cast.ts`.

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS. If a fixed-seed generator test no longer finds its label within 200 attempts because the cast changed the rng stream, change that test's seed (say so in the commit message); never loosen the verifier.

- [ ] **Step 5: Commit** `feat(engine): Whelk Bay cast, vocabulary, flavour and banned words`.

---

### Task 5: Whelk Bay clue text, first person and display names

**Files:**
- Modify: `engine/test/text.test.ts` (rewrite), `engine/src/text.ts`, `engine/src/generate.ts` (one call)

**Interfaces:**
- Consumes: `VOCAB`, `ROLES`, `BANNED_EVERYWHERE`, `findBanned` (Task 4); `map.groupLabels` / `map.lineLabels` (Task 2).
- Produces: `renderClue(clue: Clue, map: MapDef, roster: Roster, rng: Rng, speaker?: number): string`. Exactly one `rng.pick` per non-flavour clue. Placeholders:
  - `{n}`: number word as now ("no", "exactly one" … "exactly twenty").
  - `{who}`: guilty `VOCAB.guilty.one` / `.many` by n; innocent `` `${VOCAB.innocent.one} person` `` / `` `${VOCAB.innocent.many} people` ``. `{whoPl}`: always the plural. `{is}`: "is" / "are". `{adj}`: `` `a ${VOCAB.guilty.one}` `` or `VOCAB.innocent.one`.
  - `{group}` / `{other}` (groups): `role:<id>` → `"the " + ROLES[id].many`, else `"the " + pluralise(id)`; `neighbours:<i>` → `"my neighbours"` when `i === speaker`, else `"<name>'s neighbours"`; a map group → `map.groupLabels[id]`.
  - `{whose}`: `"my"` when `clue.person === speaker`, else `"<name>'s"`. `{line}`: `map.lineLabels[clue.line]`. `{person}` / `{other}` (people): first names.
  - First person: `memberOfCount` with `person === speaker` uses `memberOfCountSelf`; `between` with `from === speaker` or `to === speaker` uses `betweenSelf`, where `{other}` is the other endpoint. `memberOfCount` uses `.one` when `n === 1`, else `.many`. Without `speaker`, nothing is first person.
  - `fill` still capitalises the first character.
- Generator: `renderClue(clue, map, roster, rng, p)`, where `p` is the clue's position.

Template copy (exact; third-person lines are the setting doc's §2 table):

```ts
export const TEMPLATES = {
  countInGroup: ["There {is} {n} {who} among {group}.", "Among {group}, I make it {n} {who}.", "{n} {who} in {group}. I counted twice."],
  countNeighbours: ["Among {whose} neighbours there {is} {n} {who}.", "Count {whose} neighbours and you'll find {n} {who}.", "{whose} neighbours? {n} {who}, I'd swear to it."],
  memberOfCount: {
    one: ["{person} is the only {who} among {group}.", "There's just the one {who} among {group}, and it's {person}.", "Among {group}, {person} is the only {who}."],
    many: ["{person} is one of {n} {who} among {group}.", "Counting {person}, who's {adj}, there are {n} {who} among {group}.", "Among {group} there are {n} {who}, and {person} is one of them."],
  },
  memberOfCountSelf: {
    one: ["I'm the only {who} among {group}.", "There's just the one {who} among {group}, and it's me.", "Among {group}, I'm the only {who}."],
    many: ["I'm one of {n} {who} among {group}.", "Counting me, and I'm {adj}, there are {n} {who} among {group}.", "Among {group} there are {n} {who}, and I'm one of them."],
  },
  compareGroups: {
    more: ["{group} have more {whoPl} than {other}.", "There are more {whoPl} among {group} than among {other}.", "Fewer {whoPl} among {other} than among {group}."],
    fewer: ["{group} have fewer {whoPl} than {other}.", "There are fewer {whoPl} among {group} than among {other}.", "More {whoPl} among {other} than among {group}."],
    same: ["{group} and {other} have the same number of {whoPl}.", "Count the {whoPl} in {group}, then in {other}: it's a tie.", "Just as many {whoPl} among {group} as among {other}."],
  },
  parity: ["There's an {parity} number of {whoPl} among {group}.", "Count the {whoPl} among {group}: it comes out {parity}.", "Among {group}, the number of {whoPl} is {parity}, not {notParity}."],
  between: ["Along {line}, there {is} {n} {who} between {person} and {other}, not counting those two.", "Walk {line} and you'll pass {n} {who} between {person} and {other}. Don't count either of them.", "Between {person} and {other}, along {line}, I count {n} {who}, leaving those two out."],
  betweenSelf: ["Along {line}, there {is} {n} {who} between me and {other}, not counting the two of us.", "Walk {line} and you'll pass {n} {who} between me and {other}. Don't count either of us.", "Between me and {other}, along {line}, I count {n} {who}, leaving the two of us out."],
} as const;
```

- [ ] **Step 1: Rewrite `engine/test/text.test.ts`** on `beach-huts-10` with roster `NAMES.slice(0, 10)`, roles alternating `lifeguard` / `ice-cream-seller`, 50 seeds. Positions: 0 f1, 1 f2, 2 f3, 3 f4, 4 f5, 5 f6, 6 b1, 7 b2, 8 b3, 9 b4. Keep the existing tests for determinism, one rng draw (also with a speaker), flavour unchanged, `/^[A-Z].*[.]$/`, and role pluralise fallback (`witch`, `lady`, `cook`, `boss`, `fox`, `day`). New or changed assertions:
  - Mentions: each sample mentions its names, its group/line display name (e.g. `group: "striped"` → "the striped huts", `line: "front-row"` → "the front row from the slipway to the café", `role:ice-cream-seller` → "the ice cream sellers") and its number word; a `memberOfCount` at n = 1 contains `/the only|just the one/` instead of a number word.
  - Copy pin: for `{ kind: "countInGroup", group: "back", status: "guilty", n: 1 }`, the set of 50 renders equals exactly `{"There is exactly one fiddler among the back-row huts.", "Among the back-row huts, I make it exactly one fiddler.", "Exactly one fiddler in the back-row huts. I counted twice."}`.
  - Copy pin, first person: `{ kind: "between", line: "front-row", from: 1, to: 3, status: "guilty", n: 0 }` with speaker 1 renders exactly the three `betweenSelf` lines with `{other}` = name at 3 and `{line}` = the front-row label.
  - Zero: "no fiddlers" / "no honest people"; never `/zero|exactly no/`.
  - Agreement, n = 0…10, both statuses, for `countInGroup`, `countNeighbours`, `memberOfCount` (n ≥ 1) and `between`: n = 1 → contains `exactly one fiddler` or `exactly one honest person` (or "the only" form) and no `/people|\bare\b/`; otherwise the plural noun and no `/\bperson\b|people is\b/`.
  - Between says endpoints are excluded: every render matches `/not counting|don't count|leaving/i`.
  - Review Focus 3, first person: `countNeighbours` with `person === speaker` → contains "my neighbours", not the speaker's name; `countInGroup`, `parity` and `compareGroups` (both as `a` and as `b`) on `neighbours:<speaker>` → contain "my neighbours", and a render starting with it starts "My neighbours"; `memberOfCount` with `person === speaker` → matches `/\bI'm\b|\bme\b/` and not the name, for n = 1 and n = 2; `between` with `to === speaker` → contains `me and <name at from>`; with no speaker or an unrelated speaker → no "my neighbours", no "me and".
  - Status words: across every kind × both statuses × n ∈ {0, 1, 2} (n ≥ 1 for `memberOfCount`) × speaker ∈ {none, involved} × 50 seeds, `findBanned(text, BANNED_EVERYWHERE)` is `[]`, and no text matches `/innocent|guilty|straight/i`.
  - Unlabelled map: on `rect-5x4`, group `"corners"` renders as "corners".

- [ ] **Step 2: Run** `npx vitest run test/text.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `engine/src/text.ts`** with the templates above and the placeholder rules; delete `counted()`'s "innocent / guilty people" wording. In `generate.ts`, pass the clue's position as `speaker`.

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS (same seed caveat as Task 4 Step 4).

- [ ] **Step 5: Commit** `feat(engine): Whelk Bay clue wording with first-person speakers`.

---

### Task 6: Flavour lines never repeat within a case

**Files:**
- Modify: `engine/test/generate.test.ts`, `engine/src/generate.ts`, `engine/cli/alibi.ts`

**Interfaces:**
- Produces: `GenerateOptions.flavour: readonly string[]` (required). `generateCase` throws `GenerationError("need <size> flavour lines, got <n>")` before any attempt when `o.flavour.length < o.map.size`. Each attempt shuffles `o.flavour` once (`rng.shuffle`) at the point where flavour is assigned today, and gives the k-th flavour clue the k-th line. The inline `FLAVOUR` constant in `generate.ts` is deleted. The CLI passes `flavour: FLAVOUR`.

- [ ] **Step 1: Write failing tests** in `engine/test/generate.test.ts` (`options()` gains `flavour: FLAVOUR`):
  - Property, `numRuns: 20`, random seeds, `round-table-10`, target `"Easy"`, `flavour: FLAVOUR.slice(0, 10)` (exactly the map size, so any repeat shows): the case's flavour texts are unique and every one is in that slice.
  - Review Focus 4: `flavour: FLAVOUR.slice(0, 9)` on `round-table-10` throws an error with `name === "GenerationError"` whose message contains `flavour`, and `onAttempt` is never called.
  - Determinism still holds with the new option (the existing test).

- [ ] **Step 2: Run** `npx vitest run test/generate.test.ts`. Expected: FAIL (type error or missing behaviour).

- [ ] **Step 3: Implement** as in Interfaces.

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Commit** `feat(engine): no repeated flavour line within a case`.

---

### Task 7: Public entry point `engine/src/index.ts`

**Files:**
- Create: `engine/test/index.test.ts`, `engine/src/index.ts`

**Interfaces:**
- Produces: `engine/src/index.ts`, re-exporting exactly the contract's list:
  - values: `parseMap`, `compileCase`, `isProvable`, `counterexample`, `analyse`, `provable`, `easiestStep`, `hint`, `replay`, `labelForWeekday`, `VOCAB`, `ROLES`, `BANNED_EVERYWHERE`, `BANNED_IN_FLAVOUR`, `findBanned`
  - types (`export type`): `RawMap`, `MapDef`, `CaseFile`, `Status`, `Knowledge`, `Compiled`, `Roster`, `Hint`, `Step`, `Label`

- [ ] **Step 1: Write failing tests** in `engine/test/index.test.ts`:
  - `Object.keys(await import("../src/index.ts")).sort()` equals `["BANNED_EVERYWHERE", "BANNED_IN_FLAVOUR", "ROLES", "VOCAB", "analyse", "compileCase", "counterexample", "easiestStep", "findBanned", "hint", "isProvable", "labelForWeekday", "parseMap", "provable", "replay"]`.
  - A type-only import of all ten types from `../src/index.ts`, each used in a typed `const` so `tsc` checks they resolve.
  - Smoke test through the entry point only: read `../../cases/2026-12-14.json`, parse `maps/<c.map>.json` (by the case's own map id, so it survives Task 9's regeneration), `compileCase`, then `easiestStep(map.size, [...logic].map(([id, compiled]) => ({ id: String(id), compiled })), start)` is not `null` and `isProvable` on its `pos` and `status` is `true`.

- [ ] **Step 2: Run** `npx vitest run test/index.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Write `engine/src/index.ts`.**

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS (`browser-safe.test.ts` covers the new file).

- [ ] **Step 5: Commit** `feat(engine): public entry point for the web app`.

---

### Task 8: Hand-made tutorial case

**Files:**
- Create: `engine/test/tutorial.test.ts`, `cases/tutorial.json`
- Modify: `engine/test/cases.test.ts`

**Interfaces:**
- Consumes: `compileCase`, `verifyCase`, `renderClue`, `FLAVOUR`, `toJSON`/`fromJSON`.
- Produces: `cases/tutorial.json` (id `"tutorial"`, map `tutorial-6`), which the web plan's tutorial plays.

The case (designed and checked on 2026-12-10 against a scratch copy of the map with the current engine: `Easy {"steps":5,"maxLevel":1,"level2Steps":0,"level3Steps":0,"onlyOneMoveSteps":3}`). Fiddlers are Gus (f4) and Shona (b2); the chain teaches neighbours, then "between", then a count of two, then that a fiddler tells the truth:

```json
{ "id": "tutorial", "version": 1, "map": "tutorial-6",
  "people": [ {"pos":0,"name":"Pearl","role":"lifeguard"}, {"pos":1,"name":"Raj","role":"ice-cream-seller"}, {"pos":2,"name":"Ivy","role":"lifeguard"},
              {"pos":3,"name":"Gus","role":"ice-cream-seller"}, {"pos":4,"name":"Kofi","role":"lifeguard"}, {"pos":5,"name":"Shona","role":"ice-cream-seller"} ],
  "start": [0], "answer": 40,
  "clues": {
    "0": {"kind":"countNeighbours","person":0,"status":"guilty","n":0,"scope":[0,1],"text":"My neighbours? No fiddlers, I'd swear to it."},
    "1": {"kind":"between","line":"front-row","from":1,"to":3,"status":"guilty","n":0,"scope":[2],"text":"Between me and Gus, along the front row from the slipway to the café, I count no fiddlers, leaving the two of us out."},
    "2": {"kind":"countNeighbours","person":2,"status":"guilty","n":2,"scope":[1,2,3,5],"text":"Count my neighbours and you'll find exactly two fiddlers."},
    "3": {"kind":"countInGroup","group":"back","status":"guilty","n":1,"scope":[4,5],"text":"There is exactly one fiddler among the back-row huts."},
    "4": {"kind":"flavour","scope":[],"text":"I'd give anything for a cup of tea and a sit-down."},
    "5": {"kind":"flavour","scope":[],"text":"Sun's out, flask's out."} },
  "difficulty": { "label": "Easy", "metrics": {"steps":5,"maxLevel":1,"level2Steps":0,"level3Steps":0,"onlyOneMoveSteps":3} } }
```

- [ ] **Step 1: Write failing tests.**
  - `engine/test/tutorial.test.ts`: `cases/tutorial.json` verifies `ok` on `tutorial-6` with label `Easy` and metrics deep-equal to the stored ones; 6 people, `start` `[0]`; every logic clue's `text` is one of the strings `renderClue(clue, map, roster, seeded(s), Number(id))` produces over 50 seeds (the hand-made copy stays in sync with the templates); every flavour text is in `FLAVOUR`.
  - `engine/test/cases.test.ts`: the weekday-label assertion applies only to files matching `/^\d{4}-\d{2}-\d{2}\.json$/`; every case file round-trips byte-identically: `toJSON(fromJSON(s)) + "\n" === s`.

- [ ] **Step 2: Run** `npx vitest run test/tutorial.test.ts test/cases.test.ts`. Expected: FAIL (file missing; `tutorial.json` has no weekday).

- [ ] **Step 3: Write `cases/tutorial.json`** with the content above, then normalise it to `toJSON` form:
  `node --input-type=module -e "import { readFileSync, writeFileSync } from 'node:fs'; import { fromJSON, toJSON } from './src/case.ts'; const f = process.argv[1]; writeFileSync(f, toJSON(fromJSON(readFileSync(f, 'utf8'))) + '\n');" ../cases/tutorial.json`

- [ ] **Step 4: Run** `node cli/alibi.ts check ../cases/tutorial.json --maps maps`. Expected: `Easy {"steps":5,"maxLevel":1,"level2Steps":0,"level3Steps":0,"onlyOneMoveSteps":3}`. Then the full suite and typecheck. Expected: PASS.

- [ ] **Step 5: Commit** `feat(cases): hand-made tutorial case on tutorial-6`.

---

### Task 9: Regenerate 2026-12-14..20 with Whelk Bay text

**Files:**
- Modify: `engine/test/cases.test.ts`, `cases/2026-12-14.json` … `cases/2026-12-20.json`, `README.md` (the `generate` example)

**Interfaces:**
- Consumes: the CLI `generate` (now with the Whelk Bay cast, wording and flavour).
- Produces: seven dated cases on `beach-huts-10` (see the Part 1 week ruling) for the web plan.

- [ ] **Step 1: Write failing tests** in `engine/test/cases.test.ts`, for every case file:
  - every clue `text` has `findBanned(text, BANNED_EVERYWHERE)` equal to `[]`
  - every flavour text is in `FLAVOUR`, and no flavour text repeats within the case
  - every person's `name` is in `NAMES` and `role` is a `ROLES` id

- [ ] **Step 2: Run** `npx vitest run test/cases.test.ts`. Expected: FAIL on the seven placeholder cases ("guilty", placeholder names).

- [ ] **Step 3: Regenerate.** `node cli/alibi.ts generate --from 2026-12-14 --days 7 --map maps/beach-huts-10.json --out ../cases`. Expected: 7 lines, `Easy, Medium, Medium, Hard, Hard, Expert, Fiendish`, each with an attempt count ≤ 200. If a date throws `GenerationError`, generate that date alone with `--map maps/rect-5x4.json --days 1`, continue with the remaining dates on `beach-huts-10`, and report the date and attempts.

- [ ] **Step 4: Verify.** `for f in ../cases/2026-12-*.json; do node cli/alibi.ts check $f --maps maps || exit 1; done`, then the full suite and typecheck. Expected: every check prints its label, all tests PASS.

- [ ] **Step 5: Update `README.md`**: the `generate` example uses `maps/beach-huts-10.json`.

- [ ] **Step 6: Commit** `feat(cases): regenerate the first week with Whelk Bay text`. Merge danger: rewrites committed cases; a two-way door only because none is released (localhost phase).

---

# Part 2: maps 2–7 and the schedule (after the web plan)

**Map acceptance rule (decisions D19, setting "Settled after review" 4).** `node cli/alibi.ts accept-map maps/<id>.json --weekday <Day>` must print `accepted`: at least 7 of the 8 dates succeed within 200 attempts, and each success takes under 30 s on the dev laptop. If it prints `rejected`, tune, one lever per round, in order: (1) groups, (2) links, (3) size within ±2 positions. Re-run after each round. **At most 2 rounds.** If still rejected, stop that task, leave the map uncommitted, and report the per-date output of each round to the user; weekday reassignment is the user's call. Rough guide: failures on Hard/Expert/Fiendish usually mean the map gives away too much (merge or drop the smallest groups); failures on Easy/Medium usually mean too little (add a small group).

**Every Part 2 map task follows the same steps.** Each task below gives only its data and its shape test.
1. Write the shape test in `engine/test/map.test.ts` (load the map, assert the facts listed). The generic tests from Task 3 (validates, labels every key) and Task 4 (map words banned in flavour) apply automatically.
2. Run `npx vitest run test/map.test.ts`. Expected: FAIL (file missing).
3. Write `engine/maps/<id>.json` from the task's data. Labels and keys are verbatim from setting doc §3.
4. Run `npx vitest run test/map.test.ts && node cli/alibi.ts check-map maps/<id>.json`. Expected: PASS, `ok`.
5. Run `npx vitest run test/whelk-bay.test.ts`. Expected: FAIL listing the map's words missing from `BANNED_IN_FLAVOUR`. Add exactly those to `MAP_WORDS` in `engine/src/whelk-bay.ts`. If a flavour line now fails, rewrite that line (British English, fits any role, sounds like no evidence) so the count stays ≥ 40. Re-run. Expected: PASS.
6. Run the acceptance command (rule above). Expected: `accepted`.
7. Run the full suite and typecheck. Expected: PASS.
8. Commit `feat(maps): <id>`, with the `accept-map` summary line (and any tuning rounds) in the message body.

Coordinates use the setting doc's convention: sea at the top, so smaller `y` is further out to sea.

### Task 10: `accept-map` command

**Files:**
- Modify: `engine/test/cli.test.ts`, `engine/cli/alibi.ts`, `README.md` (CLI list)

**Interfaces:**
- Produces: `node cli/alibi.ts accept-map <map.json> --weekday <Mon|Tue|Wed|Thu|Fri|Sat|Sun>`.
  - Dates: the first 8 dates with that UTC weekday on or after `2026-12-14`. Target: `labelForWeekday(date)`. Seed: the date. Options as `generate` (`NAMES`, role ids, `FLAVOUR`, `maxAttempts` 200).
  - One line per date: `<date> <label> <attempts> <ms>ms`, or `<date> <label> FAIL <ms>ms` when `GenerationError` is thrown (caught; other errors propagate).
  - Last line: `accepted <k>/8, slowest <ms>ms` and exit 0 when k ≥ 7 and every success took < 30 000 ms; otherwise `rejected <k>/8, slowest <ms>ms` and exit 1. A bad or missing `--weekday` is a usage error (exit 2).

- [ ] **Step 1: Write failing tests** in `engine/test/cli.test.ts`:
  - `accept-map maps/beach-huts-10.json --weekday Mon` → exit 0, 9 output lines, the first `^2026-12-14 Easy \d+ \d+ms$`, the last `^accepted [78]/8, slowest \d+ms$`.
  - `accept-map maps/tutorial-6.json --weekday Sun` → exit 1, last line `^rejected \d/8`, and at least one `FAIL` line (a 6-position map cannot reach Fiendish; probed on 2026-12-10).
  - `accept-map maps/beach-huts-10.json --weekday Funday` → exit 2.

- [ ] **Step 2: Run** `npx vitest run test/cli.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** in `cli/alibi.ts`, timing each case with `performance.now()`.

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS. Add the command to the README's CLI list.

- [ ] **Step 5: Commit** `feat(engine): accept-map command for the map acceptance rule`.

---

### Task 11: `crazy-golf-12` (Tue, Medium)

- **Positions:** `h1..h4` at `y = 0`, `x = 0, 1, 2, 3`; `h5..h8` at `y = 1`, `x = 3, 2, 1, 0`; `h9..h12` at `y = 2`, `x = 0, 1, 2, 3`. No position labels.
- **Links:** `h1–h2–…–h12` (11), rope bridge `h2–h7`, tunnel `h6–h11`. Total 13.
- **Groups / labels:** `lighthouse` h1–h4 "the lighthouse holes"; `ship` h5–h8 "the pirate-ship holes"; `waterfall` h9–h12 "the waterfall holes"; `water` h2, h7, h10 "the water holes".
- **Lines:** `course` h1…h12 "the course from the first tee to the last hole".
- **Shape test:** size 12; `links.length === 13`; `h1` has 1 neighbour, `h2`, `h6`, `h7` and `h11` have 3; `water` has 3 members; `course` has 12.
- **Accept:** `--weekday Tue`.

### Task 12: `pier-14` (Wed, Medium)

- **Positions:** shady side `w1..w6` at `x = 0`, `y = 6, 5, 4, 3, 2, 1`; sunny side `e1..e6` at `x = 2`, same `y`; pier head `p1` at `(0, 0)` label "Pavilion", `p2` at `(2, 0)` label "Bandstand".
- **Links:** `wᵢ–wᵢ₊₁` and `eᵢ–eᵢ₊₁` (10), facing `wᵢ–eᵢ` (6), `w6–p1`, `e6–p2`, `p1–p2`. Total 19.
- **Groups / labels:** `arcade` w1, w2, e1, e2 "the arcade kiosks"; `middle` w3, w4, e3, e4 "the middle kiosks"; `far` w5, w6, e5, e6 "the far kiosks"; `shady` w1–w6 "the shady-side kiosks"; `sunny` e1–e6 "the sunny-side kiosks"; `head` p1, p2 "the pier-head pitches".
- **Lines:** `shady-walk` w1…w6, p1 "the shady side from the turnstile to the pavilion"; `sunny-walk` e1…e6, p2 "the sunny side from the turnstile to the bandstand".
- **Shape test:** size 14; `links.length === 19`; `w1` has 2 neighbours, `w3` 3, `p1` 2; `shady` has 6; each line has 7.
- **Accept:** `--weekday Wed`.

### Task 13: `harbour-15` (Thu, Hard)

- **Positions:** north quay `n1..n5` at `y = 0`, `x = 1..5`, `n5` label "Lighthouse"; harbour wall `m1..m3` at `x = 0`, `y = 1, 2, 3`; south quay `s1..s5` at `y = 4`, `x = 1..5`, `s5` label "Lifeboat Station"; buoys `u1` at `(3, 1.6)`, `u2` at `(3, 2.4)`.
- **Links:** `n1–…–n5` (4), `s1–…–s5` (4), `n1–m1`, `m1–m2`, `m2–m3`, `m3–s1`, `u1–u2`, punt `u1–n3`, `u2–s3`. Total 15.
- **Groups / labels:** `north` n1–n5 "the north-quay boats"; `south` s1–s5 "the south-quay boats"; `wall` m1–m3 "the harbour-wall boats"; `buoys` u1, u2 "the boats on the buoys"; `mouth` n4, n5, s4, s5 "the boats by the harbour mouth"; `fishing` n2, m2, s4, u1 "the fishing boats".
- **Lines:** `quay` n5, n4, n3, n2, n1, m1, m2, m3, s1, s2, s3, s4, s5 "the quay from the lighthouse to the lifeboat station"; `punt` n3, u1, u2, s3 "the punt run from the north quay to the south quay".
- **Shape test:** size 15; `links.length === 15`; `n5` has 1 neighbour, `n3` 3, `u1` 2; `quay` has 13, `punt` 4.
- **Accept:** `--weekday Thu`.

### Task 14: `funfair-16` (Fri, Hard)

- **Positions:** `W` at `(0, 0)` label "Big Wheel"; ring `r0..r11` at `(2·sin(30k°), −2·cos(30k°))` for `rk`, rounded to 4 decimals (r0 at the top, clockwise, r6 at the bottom), `r6` label "Waltzer"; `H` at `(0, −3)` label "Helter-Skelter"; `M` at `(0, 3)` label "Hook-a-Duck"; `G` at `(0, 4)` label "Gate".
- **Links:** ring `rᵢ–rᵢ₊₁` including `r11–r0` (12), spokes `W–r0`, `W–r3`, `W–r6`, `W–r9`, `H–r0`, `G–M`, `M–r6`. Total 19.
- **Groups / labels:** `rides` W, H, r0, r2, r4, r6, r8, r10 "the rides"; `sideshows` r1, r5, r7, r11, M "the sideshows"; `food` r3, r9, G "the food stalls"; `gate` G, M, r5, r6, r7 "the pitches by the gate"; `wheel` r0, r3, r6, r9 "the pitches under the big wheel".
- **Lines:** `midway` G, M, r6, W "the midway from the gate to the big wheel"; `bunting` H, r0, r1, r2, r3, r4, r5, r6 "the bunting walk from the helter-skelter to the waltzer".
- **Shape test:** size 16; `links.length === 19`; `W`, `r0` and `r6` have 4 neighbours, `G` 1; `midway` has 4, `bunting` 8.
- **Accept:** `--weekday Fri`.

### Task 15: `promenade-18` (Sat, Expert)

- **Positions** (labels in order):
  - beach `b0..b5` at `y = 0`, `x = 0, 1.2, 2.4, 3.6, 4.8, 6`: "Donkey Stand", "Deckchairs", "Lifeguard Tower", "Sandcastle Patch", "Windbreaks", "Rock Pools"
  - prom `p0..p4` at `y = 1.5`, `x = 0, 1.5, 3, 4.5, 6`: "West Shelter", "Clock Tower", "Bandstand", "East Shelter", "Tram Stop"
  - shops `s0..s6` at `y = 3`, `x = 0..6`: "Chippy", "Rock Shop", "Arcade", "Bingo Hall", "Gift Shop", "Ice Cream Parlour", "B&B"
- **Links:** `s0–…–s6` (6), `p0–…–p4` (4), `b0–…–b5` (5), zebra crossings `s0–p0`, `s3–p2`, `s6–p4`, slipway steps `p1–b1`, `p3–b4`. Total 20.
- **Groups / labels:** `shops` s0–s6 "the shopfronts"; `prom` p0–p4 "the spots on the prom"; `beach` b0–b5 "the beach pitches"; `west` s0–s2, p0, p1, b0, b1 "the west-end spots"; `east` s4–s6, p3, p4, b4, b5 "the east-end spots".
- **Lines:** `shop-row` s0…s6 "the shopfronts from the chippy to the B&B"; `prom-walk` p0…p4 "the prom from the pier end to the lido end"; `sand` b0…b5 "the sand from the donkey stand to the rock pools".
- **Shape test:** size 18; `links.length === 20`; `s3` and `p2` have 3 neighbours, `b0` 1; `west` and `east` have 7 each.
- **Accept:** `--weekday Sat`.

### Task 16: `seafront-20` (Sun, Fiendish)

- **Positions:** pier `q1..q5` at `x = 0`, `y = 1, 0, −1, −2, −3`; beach `c0..c4` at `(1.5, 1)`, `(2.4, 0.4)`, `(3.3, 0)`, `(4.2, 0.4)`, `(5, 1)`; prom `p0..p4` at `y = 2`, `x = 0, 1.25, 2.5, 3.75, 5`; funfair `f0..f4` at `(4, 3)`, `(3.3, 3.6)`, `(3.6, 4.4)`, `(4.4, 4.4)`, `(4.7, 3.6)`. No position labels.
- **Links:** chains `q1–…–q5`, `c0–…–c4`, `p0–…–p4`, `f0–…–f4` (16); steps `p0–q1`, `p1–c0`, `p3–c3`; funfair gate `f0–p4`; tram `q1–p2`, `p2–f0`; ferry hop `q5–c4`. Total 23.
- **Groups / labels:** `pier` q1–q5 "the pier stalls"; `beach` c0–c4 "the beach pitches"; `prom` p0–p4 "the spots on the prom"; `funfair` f0–f4 "the funfair rides"; `tram` q1, p2, f0 "the tram stops"; `ferry` q5, c4 "the ferry landings".
- **Lines:** `prom-walk` p0…p4 "the prom from the pier to the funfair"; `pier-walk` q1…q5 "the pier from the gate to the end"; `tram-line` q1, p2, f0 "the tram line from the pier gate to the funfair gate".
- **Shape test:** size 20; `links.length === 23`; `q1` has 3 neighbours, `p2` 4, `f0` 3, `c4` 2; `tram-line` has 3.
- **Accept:** `--weekday Sun`. Generation on 20 positions is the slowest; run the command in the background and expect minutes.

---

### Task 17: Weekday→map schedule and the final week

**Files:**
- Modify: `engine/test/whelk-bay.test.ts`, `engine/test/cli.test.ts`, `engine/test/cases.test.ts`, `engine/src/whelk-bay.ts`, `engine/cli/alibi.ts`, `README.md`, `cases/2026-12-14.json` … `cases/2026-12-20.json`

**Interfaces:**
- Produces:
  - `SCHEDULE = { Mon: "beach-huts-10", Tue: "crazy-golf-12", Wed: "pier-14", Thu: "harbour-15", Fri: "funfair-16", Sat: "promenade-18", Sun: "seafront-20" } as const` in `whelk-bay.ts` (not re-exported from `index.ts`). If the user reassigned a weekday after a Task 11–16 escalation, use their table.
  - `generate` takes exactly one of `--map <map.json>` (override, as now) or `--maps <dir>` (map for each date = `SCHEDULE[weekday]`, looked up by id in the directory, as `check` does). Both or neither → usage error, exit 2. A scheduled id missing from the directory → prints `unknown map "<id>" in <dir>` and exits 1. The output line format is unchanged.
  - `check`, `generate --maps` and `accept-map` share one CLI helper `loadMaps(dir: string): Map<string, MapDef>`.

- [ ] **Step 1: Write failing tests.**
  - `whelk-bay.test.ts`: every `SCHEDULE` value is the id of a file in `rawMaps()`; the seven keys are `Mon` … `Sun`.
  - `cli.test.ts`: `generate --from 2026-12-14 --days 2 --maps maps --out <tmp>` → exit 0, and the two files have `map` `beach-huts-10` and `crazy-golf-12`; with both `--map` and `--maps` → exit 2; `--maps` pointing at `test/fixtures/maps` → exit 1 with `unknown map "beach-huts-10"`.
  - `cases.test.ts`: each dated case's `map` equals `SCHEDULE[weekday of its id]`.

- [ ] **Step 2: Run** `npx vitest run test/whelk-bay.test.ts test/cli.test.ts test/cases.test.ts`. Expected: FAIL (the committed week is all `beach-huts-10`).

- [ ] **Step 3: Implement** `SCHEDULE`, `loadMaps` and `generate --maps`.

- [ ] **Step 4: Regenerate.** `node cli/alibi.ts generate --from 2026-12-14 --days 7 --maps maps --out ../cases`. Expected: 7 lines, Monday Easy through Sunday Fiendish. A failure here means a map that passed `accept-map` missed one date; report it rather than tuning silently.

- [ ] **Step 5: Verify.** `check` each dated case as in Task 9 Step 4, then the full suite and typecheck. Expected: PASS. Update the README's `generate` example to `--maps maps`.

- [ ] **Step 6: Commit** `feat(engine): weekday map schedule and the final first week`. Merge danger: rewrites committed cases again (unreleased, so two-way); after launch, released cases must never be regenerated.
