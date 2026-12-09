# Case Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dependency-free TypeScript engine that loads maps, evaluates clues, checks moves, rates difficulty, gives hints, and generates and verifies daily cases. It comes with a CLI.

**Architecture:**
- An assignment is a bitmask: bit `i` set means position `i` is guilty.
- Every clue compiles to `{ scopeMask, test(assignment) }`.
- The move checker enumerates the submasks of the unknown positions, and each technique level reuses it on a restricted scope.
- The generator builds a solve path greedily and attaches clues to marked people when the path gets stuck. Every case is then verified by replay.

**Tech Stack:**
- Node 26, which runs `.ts` directly through type stripping
- TypeScript 7.0.2, used for type-checking only
- Vitest 5.1.2
- fast-check 4.11.0
- esbuild 0.28.2 and Playwright 1.65.2, for the benchmark only

All of this was verified together on 2026-12-09.

**Spec:** `docs/superpowers/specs/2026-12-09-case-engine-design.md`. Context is in `docs/vision.md`.

## Global Constraints

- All code lives in `engine/`. It has no runtime dependencies; every package is a devDependency.
- `tsconfig.json` sets `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `noEmit`, `module: nodenext` and `target: es2024`. Imports use `.ts` extensions. No `enum` or `namespace`; use string-literal unions.
- A map has at most **20 positions**, and validation rejects more.
- "Neighbour" means exactly the map's listed links, which are symmetric. Numbers in clues are always exact.
- The guilty total is never told to the player, so the checker never uses it.
- Starting people count as marked, with their true status.
- Speed limits: a move check must take ≤ 50 ms and a level-3 hint ≤ 200 ms, at 6× CPU throttling. Phone confirmation is done separately by the user.
- Difficulty labels are exactly `"Easy" | "Medium" | "Hard" | "Expert" | "Fiendish"`.
- Generation is deterministic: the same seed gives a byte-identical case JSON.
- Clue text comes from hand-written templates, at least 3 per logical kind. Template text must never copy Clues by Sam or Murdle phrasing.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Inconsistent knowledge.** A wrong mark or a false clue leaves zero consistent assignments. `analyse` must throw `InconsistentError`. It must never report every position as provable. *(Task 3 test)*
2. **The largest map.** A 20-position map must work end to end: bit 19, masks, and submask enumeration with every position unknown. *(Task 1 provides the map, Task 4 benchmarks it, Task 8 generates on it)*
3. **Bad references.** A clue pointing at an unknown group, line, person or position must throw a clear error naming the reference, not compile to an empty mask. The same applies to a map group named with a reserved prefix, `role:` or `neighbours:`. *(Task 1 and Task 2 tests)*
4. **Degenerate clues.** The candidate generator must never emit a clue with an empty scope, such as `between` for adjacent positions, or a role group with no members. *(Task 8 test)*
5. **Already-marked positions.** Asking whether a marked position is provable, or for a counterexample about it, returns "not applicable" (`null`). It must not report a stale result. *(Task 3 test)*

---

## File Structure

```
engine/
  package.json, tsconfig.json, vitest.config.ts
  src/
    bits.ts        popcount, bit helpers, submask iteration
    map.ts         MapDef types, parseMap/validateMap, resolveGroup
    clue.ts        Clue union type, compileClue (scope + test)
    check.ts       analyse, provable, counterexample (move checker)
    ladder.ts      technique ladder: easiestStep, hint
    rate.ts        replay, metrics, rate, labelForWeekday
    text.ts        templates + renderClue
    rng.ts         seeded RNG
    candidates.ts  true candidate clues for an answer
    generate.ts    generateCase, verifyCase
    case.ts        Case type, toJSON/fromJSON
  maps/            rect-5x4.json, round-table-10.json, plus test-only bad maps under test/fixtures
  cli/alibi.ts     generate | check | check-map
  bench/           bench.ts (Playwright runner), page.ts (bundled into the page)
  test/            *.test.ts, fixtures/
cases/             generated case JSON (repo root, committed)
```

---

### Task 1: Scaffold, bit helpers, map format and validation

**Files:**
- Create: `engine/package.json`, `engine/tsconfig.json`, `engine/vitest.config.ts`, `engine/src/bits.ts`, `engine/src/map.ts`, `engine/maps/rect-5x4.json`, `engine/maps/round-table-10.json`, `engine/test/bits.test.ts`, `engine/test/map.test.ts`, `engine/test/fixtures/maps/*.json`

**Interfaces:**
- Produces:
  - `popcount(x: number): number`
  - `bit(i: number): number`
  - `maskOf(indices: number[]): number`
  - `indicesOf(mask: number): number[]`
  - `forEachSubmask(mask: number, fn: (s: number) => void): void`. It visits every submask including 0 and `mask`, using `s = (s - 1) & mask`.
  - `type RawMap = { id: string; positions: { id: string; x: number; y: number; label?: string }[]; neighbours: [string, string][]; groups: Record<string, string[]>; lines: Record<string, string[]> }`
  - `type MapDef = { id: string; size: number; positionIds: string[]; neighbourMask: number[]; groups: Record<string, number>; lines: Record<string, number[]> }`. Here `neighbourMask[i]` is the mask of position i's neighbours, `groups` maps names to masks, and `lines` holds ordered position indices.
  - `validateMap(raw: unknown): string[]`. It returns problems; an empty array means valid.
  - `parseMap(raw: unknown): MapDef`. It throws `MapError` (with `.problems: string[]`) when `validateMap` is non-empty.

- [ ] **Step 1: Scaffold `engine/`.** `package.json` has `"type": "module"`, `"engines": { "node": ">=26" }` and devDeps `typescript@7.0.2`, `vitest@5.1.2`, `fast-check@4.11.0` and `@types/node@26`. Scripts: `"test": "vitest run"`, `"typecheck": "tsc -p ."`, `"alibi": "node cli/alibi.ts"`. Use the tsconfig from Global Constraints, with `include: ["src","test","cli","bench"]`. Run `npm install` in `engine/`.

- [ ] **Step 2: Write failing tests** `engine/test/bits.test.ts`:
  - `popcount(0b1011) === 3` and `popcount(0) === 0`
  - `maskOf([0,19]) === (1 | 1 << 19)`
  - `indicesOf(maskOf([2,5,19]))` deep-equals `[2,5,19]`
  - `forEachSubmask(0b101)` visits exactly `{0,1,4,5}`
  - a property test: for random masks up to 2^20, the number of visits is `2 ** popcount(mask)`

- [ ] **Step 3: Run** `cd engine && npx vitest run test/bits.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 4: Implement `engine/src/bits.ts`.** Run the tests. Expected: PASS.

- [ ] **Step 5: Create the two maps.**
  - `rect-5x4.json`: 20 positions `r{row}c{col}`. Neighbours are all 8-direction adjacent pairs, each listed once. Groups: `"row 1"`…`"row 5"`, `"column A"`…`"column D"`, `"edges"` (14 positions) and `"corners"` (4). Lines: each row west→east, named `"row 1 west to east"`, and each column north→south.
  - `round-table-10.json`: seats `s0`…`s9` around a circle, with `(x, y)` on a unit circle. Each seat neighbours the next, clockwise, plus the seat directly opposite (`s_i` with `s_{i+5}`). Groups: `"north side"` (s0–s4), `"south side"` (s5–s9) and `"head seats"` (s0, s5). Line: `"clockwise from s0"` = s0…s9.

- [ ] **Step 6: Write failing tests** `engine/test/map.test.ts`:
  - Both maps load: `parseMap(rect).size === 20`.
  - `rect.neighbourMask` of index 0 (r1c1) has popcount 3, and of an interior cell has popcount 8.
  - `round.neighbourMask[0]` has popcount 3.
  - Neighbour masks are symmetric: for all i and j, bit j in mask[i] ⇔ bit i in mask[j].
  - One fixture per rejection rule, each asserting that `validateMap` returns a problem whose text contains the stated substring:
    - `twenty-one.json` → `"more than 20 positions"`
    - `disconnected.json` → `"disconnected"`
    - `unknown-neighbour.json` → `"unknown position"`
    - `empty-group.json` → `"empty"`
    - `duplicate-in-group.json` → `"duplicate"`
    - `line-not-path.json` → `"not a path"`
    - `reserved-group-name.json` (group named `"role:cook"`) → `"reserved"`
    - `duplicate-position-id.json` → `"duplicate position"`
  - `parseMap` on a bad fixture throws `MapError`.

- [ ] **Step 7: Run.** Expected: FAIL.

- [ ] **Step 8: Implement `engine/src/map.ts`.** Check connectivity with BFS over the neighbour links. A line is a path when each consecutive pair are neighbours. Run tests and typecheck: `npx vitest run && npx tsc -p .`. Expected: all PASS, tsc exits 0.

- [ ] **Step 9: Commit** with the message `feat(engine): scaffold, bit helpers, map format and validation`.

---

### Task 2: Clue kinds (compile to scope + test)

**Files:** Create `engine/src/clue.ts` and `engine/test/clue.test.ts`.

**Interfaces:**
- Consumes: `MapDef` and `bits.ts` from Task 1.
- Produces:
  - `type Status = "innocent" | "guilty"`
  - `type Roster = { name: string; role: string }[]`, indexed by position
  - `type Clue` = one of:
    - `{ kind: "countInGroup"; group: string; status: Status; n: number }`
    - `{ kind: "countNeighbours"; person: number; status: Status; n: number }`
    - `{ kind: "memberOfCount"; person: number; group: string; status: Status; n: number }`
    - `{ kind: "compareGroups"; a: string; b: string; status: Status; relation: "more" | "fewer" | "same" }`
    - `{ kind: "parity"; group: string; status: Status; parity: "odd" | "even" }`
    - `{ kind: "between"; line: string; from: number; to: number; status: Status; n: number }`
    - `{ kind: "flavour"; text: string }`
  - `resolveGroup(map: MapDef, roster: Roster, id: string): number`. It accepts a map group name, `"role:<role>"` or `"neighbours:<index>"`, and throws `ClueError` naming the id if it's unknown.
  - `type Compiled = { scope: number; test: (a: number) => boolean }`
  - `compileClue(clue: Clue, map: MapDef, roster: Roster): Compiled`

  Semantics. Let `count(mask, status)` = popcount(a & mask) for guilty, or popcount(~a & mask) for innocent.
  - `memberOfCount`: the person has the given status, the person is in the group, and the count equals n. Scope is the group.
  - `compareGroups`: compares `count(A)` against `count(B)`. Scope is A|B.
  - `between`: positions strictly between `from` and `to` on the line, in either order. Scope is those positions.
  - `flavour`: scope 0 and `test` always true.
  - Every scope must also include the clue's `person`, where there is one.

- [ ] **Step 1: Write failing tests** on both maps. For each kind, a hand-built assignment where the clue is true and one where it's false. Specifically:
  - `countInGroup` "corners", guilty, n=0 and n=4, on rect
  - `countNeighbours` person 0 (3 neighbours), n=0…3
  - `memberOfCount` where the person isn't in the group → `test` is false
  - `compareGroups` "same" with both counts 0
  - `parity` "odd"
  - `between` on `"clockwise from s0"` from 2 to 6 covers s3–s5, and from 6 to 2 gives the same scope
  - `resolveGroup(map, roster, "nope")` throws, with a message containing `"nope"`
  - `compileClue` with `line: "missing"` throws, with a message containing `"missing"`
  - `compileClue` with `person: 25` throws
  - a property test: for random assignments, `test(a) === test(a & scope | (random & ~scope))`, meaning bits outside the scope never matter

- [ ] **Step 2: Run** `npx vitest run test/clue.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `engine/src/clue.ts`.**

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Commit** with the message `feat(engine): clue kinds compile to scope and test`.

---

### Task 3: Move checker

**Files:** Create `engine/src/check.ts` and `engine/test/check.test.ts`.

**Interfaces:**
- Consumes: `Compiled`, `forEachSubmask` and `popcount`.
- Produces:
  - `type Knowledge = { known: number; guilty: number }`. `guilty` is always a subset of `known`.
  - `type Analysis = { count: number; alwaysGuilty: number; alwaysInnocent: number; witness: (pos: number, status: Status) => number | null }`. The two masks cover unknown positions only. `witness` returns some consistent assignment in which `pos` has `status`, or `null`.
  - `analyse(size: number, clues: Compiled[], k: Knowledge, within?: number): Analysis`. It enumerates `forEachSubmask(unknown & within)`, OR-ed with `k.guilty`, where `within` defaults to all positions. It keeps assignments where every clue passes, and throws `InconsistentError` if `count === 0`.
  - `provable(an: Analysis): { pos: number; status: Status }[]`, in ascending position order.
  - `isProvable(size, clues, k, pos, status): boolean | null`. It returns `null` if `pos` is already known.
  - `counterexample(size, clues, k, pos, status): number | null`. For a move claiming `status`, it returns a consistent assignment where `pos` has the other status. It returns `null` if the move is provable or `pos` is already known.

  Soundness note for whoever implements `within`: clues whose scope extends beyond `within` must not be passed in. That's the caller's job in Task 5, and it's documented in a JSDoc comment.

- [ ] **Step 1: Write failing tests** on rect-5x4, using a hand-made answer:
  - With no clues and nothing known, `provable` is empty.
  - A clue `countNeighbours(person 0, guilty, n=0)` with position 0 known innocent → its 3 neighbours are provable innocent.
  - Two clues, each alone proving nothing but together proving position 5 → `provable` contains 5 only when both are given.
  - `counterexample` for a non-provable move returns an assignment that passes every clue and has the opposite bit. For a provable move it returns `null`.
  - Review Focus 1: a clue contradicted by `k` → `analyse` throws `InconsistentError`.
  - Review Focus 5: `isProvable` and `counterexample` on a known position → `null`.
  - A property test with a random answer, a random subset of clues true for it, and random correct marks: the answer's status at every provable position matches the answer.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement `engine/src/check.ts`.** Track `and`, `or` and the first witness per position and status during the single enumeration.

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Commit** with the message `feat(engine): move checker with counterexamples`.

---

### Task 4: Benchmark gate (6× CPU throttle)

**Files:** Create `engine/bench/page.ts`, `engine/bench/bench.ts` and `engine/bench/RESULTS.md`. Modify `engine/package.json`: add devDeps `esbuild@0.28.2` and `playwright@1.65.2`, and the script `"bench": "node bench/bench.ts"`.

**Interfaces:** Consumes `parseMap`, `compileClue` and `analyse`.

- [ ] **Step 1: Write `bench/page.ts`.** On the rect-5x4 map, using a fixed answer, it builds three worst-case-ish scenarios, each with nothing known except one start position:
  - 1 clue
  - 3 clues
  - 6 clues

  Each scenario is timed with the median of 20 `analyse` calls. The results go on `window.__results` as `{ scenario: string; medianMs: number }[]`.

- [ ] **Step 2: Write `bench/bench.ts`.** It bundles `page.ts` with esbuild (`bundle: true, format: "esm"`) into an inline HTML page, then launches Playwright Chromium. It calls `cdp = await page.context().newCDPSession(page)` and `cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 })`, loads the page, waits for `window.__results`, and prints a table. It exits non-zero if any median is over 50 ms. Run `npx playwright install chromium` once.

- [ ] **Step 3: Run** `npm run bench`. Expected: a printed table and exit 0. **If any median is over 50 ms, stop and report.** That is the spec's switch-to-solver gate, and no further tasks proceed.

- [ ] **Step 4: Record** the table, date, machine (`uname -a`), Node version and throttle rate in `bench/RESULTS.md`. Add a line saying the real-phone confirmation is pending (the user runs it).

- [ ] **Step 5: Commit** with the message `test(engine): move-check benchmark under 6x CPU throttle`.

---

### Task 5: Technique ladder and hints

**Files:** Create `engine/src/ladder.ts` and `engine/test/ladder.test.ts`.

**Interfaces:**
- Consumes: `analyse`, `provable` and `Compiled`.
- Produces:
  - `type VisibleClue = { id: string; compiled: Compiled }`. The `id` is the speaker's position as a string.
  - `type Step = { level: 1 | 2 | 3; clueIds: string[]; pos: number; status: Status }`
  - `easiestStep(size: number, visible: VisibleClue[], k: Knowledge): Step | null`. It tries, in order:
    - **Level 1:** each clue alone, with `within = scope`.
    - **Level 2:** each unordered pair, with `within = scopeA | scopeB`.
    - **Level 3:** all clues together, with no restriction.

    It returns the first hit. Ties go to the lowest clue ids (sorted lexically by id), then the lowest position. It returns `null` if nothing is provable.
  - `type Hint = { level: 1; clueIds: string[] } | { level: 2; clueIds: string[]; area: string | null } | { level: 3; clueIds: string[]; pos: number; status: Status }`
  - `hint(size: number, visible: VisibleClue[], k: Knowledge, depth: 1 | 2 | 3, map: MapDef): Hint | null`. Its `area` is the name of the smallest map group containing `step.pos`, with ties broken by name, or `null` if no group contains it.

- [ ] **Step 1: Write failing tests**, using hand-made cases on rect-5x4:
  - One clue alone proves someone → `level === 1`.
  - Two clues are needed together → `level === 2`, with both ids.
  - A three-clue chain where no pair proves anything but all three do → `level === 3`.
  - Nothing is provable → `null`.
  - `hint(…, 3, …)` returns the same `pos` and `status` as `easiestStep`.
  - `hint(…, 2, …)` gives `area === "corners"` for a corner position on rect.
  - A timing test: `easiestStep` with 8 visible clues on rect takes < 200 ms unthrottled. This is a sanity check; Task 4 owns the real gate.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement `engine/src/ladder.ts`.**

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Extend the benchmark** (`bench/page.ts`) with the scenario `"hint, 8 clues"`: the median of `easiestStep` on rect-5x4, with 8 visible clues and one known position. Make `bench.ts` fail if that scenario's median is over **200 ms**. Run `npm run bench` and append the new table to `bench/RESULTS.md`. Expected: exit 0. If it fails, stop and report.

- [ ] **Step 6: Commit** with the message `feat(engine): technique ladder and graded hints`.

---

### Task 6: Replay, metrics and rating

**Files:** Create `engine/src/rate.ts` and `engine/test/rate.test.ts`.

**Interfaces:**
- Consumes: `easiestStep`, `analyse` and `provable`.
- Produces:
  - `type Label = "Easy" | "Medium" | "Hard" | "Expert" | "Fiendish"`
  - `type Puzzle = { size: number; answer: number; start: number[]; clues: Map<number, Compiled> }`. The `clues` map goes from speaker position to compiled clue, and flavour clues are left out.
  - `type Metrics = { steps: number; maxLevel: 1 | 2 | 3; level2Steps: number; level3Steps: number; onlyOneMoveSteps: number }`
  - `replay(p: Puzzle): { completed: boolean; steps: Step[]; metrics: Metrics }`. The start positions are known, with their answer status. Visible clues are those of known positions. Each loop takes `easiestStep`, marks that position with its answer status, and reveals its clue. `onlyOneMoveSteps` counts steps where `provable(analyse(all visible))` had exactly 1 entry. Replay stops when everyone is known (`completed: true`) or when the step is `null` (`completed: false`).
  - `rate(m: Metrics): Label`, with these initial thresholds, to be tuned by playtest later:
    - Easy: `maxLevel === 1`
    - Medium: `maxLevel === 2 && level2Steps <= 3`
    - Hard: `maxLevel === 2 && level2Steps > 3`
    - Expert: `maxLevel === 3 && level3Steps <= 2`
    - Fiendish: `maxLevel === 3 && level3Steps > 2`
  - `labelForWeekday(isoDate: string): Label`, computed in UTC:
    - Mon: Easy
    - Tue and Wed: Medium
    - Thu and Fri: Hard
    - Sat: Expert
    - Sun: Fiendish

- [ ] **Step 1: Write failing tests:**
  - A hand-made solvable puzzle replays to `completed: true`, with `steps.length === size - start.length`.
  - A puzzle missing one needed clue → `completed: false`.
  - `rate` covers each of the five threshold boundaries, for example `{maxLevel: 2, level2Steps: 3}` → Medium and `level2Steps: 4` → Hard.
  - `labelForWeekday("2026-12-14") === "Easy"`, since that's a Monday, and `"2026-12-20"` → `"Fiendish"`.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement `engine/src/rate.ts`.**

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Commit** with the message `feat(engine): replay, metrics and difficulty rating`.

---

### Task 7: Seeded RNG and clue text templates

**Files:** Create `engine/src/rng.ts`, `engine/src/text.ts`, `engine/test/rng.test.ts` and `engine/test/text.test.ts`.

**Interfaces:**
- Produces:
  - `type Rng = { next(): number; int(maxExclusive: number): number; pick<T>(xs: readonly T[]): T; shuffle<T>(xs: readonly T[]): T[] }`
  - `seeded(seed: string): Rng`. Use mulberry32 seeded by a string hash such as FNV-1a. `next()` returns a value in [0, 1).
  - `renderClue(clue: Clue, map: MapDef, roster: Roster, rng: Rng): string`

  Templates live in a `TEMPLATES` record keyed by kind, with **at least 3 phrasings per non-flavour kind**. Placeholder helpers:
  - `{person}` becomes the roster name.
  - `{group}` becomes a display name: a map group name as is, `role:cook` → "the cooks", `neighbours:i` → "{name}'s neighbours".
  - `{n}` becomes a number word: 0 → "no", 1 → "exactly one", 2 → "exactly two", up to "exactly twenty".
  - `{status}` agrees with the number: "innocent" or "guilty", with matching person/people phrasing.

  Flavour clues render their own `text`. Write the phrasings yourself, plainly and in British English. No sentence may copy Clues by Sam or Murdle wording.

- [ ] **Step 1: Write failing tests:**
  - `seeded("2026-12-14")` gives the same first 5 `next()` values on two instances, and a different seed gives different values.
  - `shuffle` returns a permutation.
  - For every kind, a sample clue's rendered text contains the referenced person names, group display names and the number word.
  - For each kind, rendering with 50 different seeds produces at least 3 distinct strings.
  - `n=0` renders "no" with a plural noun, for example "no guilty people", never "exactly zero".
  - Rendering is deterministic for a fixed seed.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement both files.**

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Commit** with the message `feat(engine): seeded rng and hand-written clue templates`.

---

### Task 8: Candidate clues, generator and verifier

**Files:** Create `engine/src/candidates.ts`, `engine/src/generate.ts`, `engine/src/case.ts`, `engine/test/candidates.test.ts` and `engine/test/generate.test.ts`.

**Interfaces:**
- Consumes everything above.
- Produces:
  - `candidateClues(map: MapDef, roster: Roster, answer: number, speaker: number): Clue[]`. It returns every instantiation, true under `answer`, across kinds × groups (map groups, roles and neighbourhoods) × persons × lines × status. It excludes any clue whose compiled scope is 0 or whose scope is only the speaker (Review Focus 4).
  - `type CaseFile = { id: string; version: 1; map: string; people: { pos: number; name: string; role: string }[]; start: number[]; clues: Record<string, Clue & { text: string; scope: number[] }>; answer: number; difficulty: { label: Label; metrics: Metrics } }`. It lives in `case.ts`, with `toJSON(c: CaseFile): string` (stable key order, 2-space indent) and `fromJSON(s: string): CaseFile`.
  - `type GenerateOptions = { id: string; map: MapDef; target: Label; seed: string; names: string[]; roles: string[]; maxAttempts?: number }`. `maxAttempts` defaults to 200.
  - `generateCase(o: GenerateOptions): CaseFile`. It throws `GenerationError` after `maxAttempts`.
  - `verifyCase(c: CaseFile, map: MapDef): { ok: boolean; problems: string[]; label: Label; metrics: Metrics }`. It checks:
    - unique solution: `analyse` over all clues from the start knowledge gives `count === 1`
    - `replay` completes
    - every clue's `test(answer)` is true
    - each stored `scope` equals the compiled scope
    - the recomputed label equals the stored label

  Generator algorithm, per spec § Generator. The sampling strategy is the builder's choice.
  1. Shuffle names and take `map.size`. Assign roles round-robin over a shuffled `roles` slice of length `max(2, floor(size / 5))`.
  2. Choose the guilty set with a size uniform in `[ceil(0.3·size), floor(0.6·size)]`. Choose one start position.
  3. Loop:
     - If something is provable at level ≤ the target's max level, mark it (the easiest step) and continue.
     - Otherwise, take the marked positions with no clue yet as slots. If there are none, the attempt fails.
     - For a random slot, sample candidates until one creates ≥ 1 newly provable position and its `easiestStep` level is ≤ the target's max level. The max levels are: Easy 1, Medium and Hard 2, Expert and Fiendish 3.
     - Attach it. If no candidate works for any slot, the attempt fails.
  4. Give leftover positions a flavour clue from a small hand-written list, with probability 0.5.
  5. Render the text and `verifyCase`. Accept the case only if `ok` and `label === target`. The attempt seed is `${seed}#${attempt}`, so results stay deterministic.

  Names and roles are placeholder lists in `engine/src/placeholder-cast.ts`: 30 short, distinct first names and 6 roles. The real cast arrives with the setting design.

- [ ] **Step 1: Write failing tests:**
  - `candidateClues` returns only clues whose compiled `test(answer)` is true, and none has an empty scope.
  - `between` on adjacent positions is never emitted.
  - For each label in `["Easy","Medium","Hard"]` and both maps, `generateCase` with seed `"t"` returns a case whose `verifyCase` is `ok`, with the right label. If a label can't be hit on the 10-seat map within 200 attempts, assert that `GenerationError` is thrown and note it in the commit message.
  - Generation is deterministic: two calls with the same options give identical `toJSON` output.
  - `toJSON` → `fromJSON` → `toJSON` round-trips to an identical string.
  - A property test, `numRuns: 25`, over random seeds on rect-5x4 with target `"Medium"`: every generated case verifies `ok`.
  - Tampering is caught: flip one bit of `answer` in a generated case and `verifyCase` reports `ok: false`.
  - Generating on rect-5x4 (Review Focus 2) completes within the test timeout, set to 60 s.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement the four files.**

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS. Report how many attempts the generator needed per label, as a rough measure.

- [ ] **Step 5: Commit** with the message `feat(engine): candidate clues, generator and case verifier`.

---

### Task 9: CLI and a first generated week

**Files:** Create `engine/cli/alibi.ts`, `engine/test/cli.test.ts`, and `cases/2026-12-14.json` through `cases/2026-12-20.json`. Modify the root `README.md` to add an engine usage section.

**Interfaces:**
- Consumes: `parseMap`, `generateCase`, `verifyCase`, `toJSON`, `fromJSON` and `labelForWeekday`.
- Produces these commands, run as `node cli/alibi.ts <cmd>` from `engine/`:
  - `check-map <map.json>`: exits 0 and prints `ok`, or exits 1 and prints one problem per line.
  - `check <case.json> --maps <dir>`: loads the case's map by id from the directory. It prints the label and metrics and exits 0, or prints the problems and exits 1.
  - `generate --from <YYYY-MM-DD> --days <n> --map <map.json> --out <dir>`: each date's target is `labelForWeekday(date)` and its seed is the date. It writes `<dir>/<date>.json` and prints one line per day: date, label, attempts.

- [ ] **Step 1: Write failing tests** in `test/cli.test.ts`, spawning `node cli/alibi.ts` with `node:child_process` `spawnSync`:
  - `check-map maps/round-table-10.json` → exit 0
  - `check-map test/fixtures/maps/disconnected.json` → exit 1 with stdout containing "disconnected"
  - `generate --from 2026-12-14 --days 2 …` into a temp dir writes 2 files, and `check` on each exits 0
  - `check` on a tampered file exits 1

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement `cli/alibi.ts`** with `node:util` `parseArgs`. No dependencies.

- [ ] **Step 4: Run the full suite and typecheck.** Expected: PASS.

- [ ] **Step 5: Generate the first week:** `node cli/alibi.ts generate --from 2026-12-14 --days 7 --map maps/rect-5x4.json --out ../cases`. Expected: 7 lines printed, Monday Easy through Sunday Fiendish, and then `check` passes on all 7. If Expert or Fiendish can't be generated, report it with the attempt counts instead of loosening the verifier.

- [ ] **Step 6: Update `README.md`** with how to run the tests, the benchmark and the three CLI commands.

- [ ] **Step 7: Commit** with the message `feat(engine): CLI and first generated week of cases`.
