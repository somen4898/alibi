# Architecture

Whelkwise has two halves that share one engine:

- **Offline:** the engine **generates and proves** each day's case and writes it to `cases/<date>.json`.
- **In the browser:** the same engine **checks every move**. It runs in Svelte with no server and no AI.

```mermaid
flowchart LR
  subgraph Offline["Offline (Node CLI)"]
    M[engine/maps/*.json] --> G[generate]
    W[whelk-bay.ts<br/>cast · words · flavour] --> G
    G --> V{verifyCase}
    V -- accepted --> C[cases/YYYY-MM-DD.json]
    V -- rejected --> G
  end
  subgraph Browser["Browser (Vite + Svelte 5)"]
    C --> L[load.ts]
    M --> L
    L --> GM[game/model.ts]
    GM <--> E[engine/src/index.ts]
    GM --> UI[CaseScreen · Board · MoveSheet · ClueList · AskClem]
    UI --> S[(localStorage<br/>results by date · saved game)]
  end
```

The engine is written **once** in TypeScript and used in both places. The generator and the game therefore can't disagree about whether a move is provable (decision D3).

---

## 1. The engine (`engine/`)

It has no runtime dependencies and runs in the browser: a test fails if `engine/src` uses any Node API. The web app imports **only** from `engine/src/index.ts`.

### Core idea: brute force, made small

- A case has at most **20 people**. Each is innocent or guilty (shown in the UI as Honest or Fiddler), so a full assignment is a **20-bit number**.
- Every clue compiles to `{ scope, test }`:
  - `scope` is a bitmask of the people the clue talks about.
  - `test(assignment)` returns true or false.
- **"Is this mark provable?"** means: enumerate every assignment of the *unknown* people, keep the ones where every visible clue holds, and check whether that person has the same status in all of them. That's at most 2²⁰ ≈ 1M candidates. In practice clues prune the search early: about **30 ms** at 6× CPU throttle, against a 50 ms budget, recorded in `engine/bench/RESULTS.md`.

| Module | Responsibility |
|---|---|
| `bits.ts` | popcount, masks, submask enumeration |
| `map.ts` | map format + validation. Positions with x/y, explicit neighbour links, named groups ("the front-row huts"), ordered lines ("the pier from the gate to the end"), display labels |
| `clue.ts` | clue kinds → `{scope, test}`. Kinds: count in a group, count among neighbours, "X is one of N", compare two groups, odd/even, between two people on a line |
| `check.ts` | `analyse` (enumerate consistent assignments), `provable`, `isProvable`, `counterexample` |
| `ladder.ts` | the **technique ladder**: level 1 = one clue alone, level 2 = a pair, level 3 = everything. `easiestStep` and graded `hint`s |
| `rate.ts` | `replay` a case as a careful player would, collect metrics, `rate` → Easy … Fiendish, `labelForWeekday` |
| `rng.ts` | seeded RNG (FNV-1a → mulberry32), so the same date always gives the same case |
| `text.ts` | renders clue sentences in the game's voice. Exact numbers, endpoints of a "between" excluded, first person when the clue is about the speaker ("my neighbours", "between me and Gus") |
| `whelk-bay.ts` | the setting: Honest/Fiddler vocabulary, 8 roles, 69 names, 44 flavour lines, banned-word lists, weekday → map schedule |
| `candidates.ts` | every true clue for a given answer and speaker |
| `generate.ts` | builds a case (below) |
| `case.ts` | case file type, JSON, `compileCase`, `verifyCase` |
| `index.ts` | the public API for the web app |

### Generating a case

```mermaid
flowchart TD
  A[seed = date + attempt] --> B[deal cast + roles,<br/>pick hidden answer,<br/>reveal one start person]
  B --> C{anything provable<br/>at ≤ target level?}
  C -- yes --> D[mark easiest step,<br/>reveal that person's clue slot]
  D --> C
  C -- no --> E[attach a true clue to a revealed person<br/>that unlocks a new step at ≤ target level]
  E -- none works --> X[attempt fails → next seed]
  E --> C
  C -- everyone marked --> F[flavour lines on the rest,<br/>render text]
  F --> V{verifyCase:<br/>one answer · replay completes ·<br/>clues true · label = target}
  V -- ok --> OUT[case JSON]
  V -- fail --> X
```

**The fairness guarantees** are checked twice for every accepted case:

1. **Exactly one answer** fits all the clues.
2. **A full replay** from the start reaches "everyone marked" using only provable steps, so no guessing is ever needed.
3. **An independent brute-force oracle** in the tests confirms both of these without using the engine's own solver.

### Maps and the weekly schedule

Maps are hand-designed JSON in `engine/maps/`. Each must pass `accept-map`: at least 7 of 8 same-weekday dates generate at the target difficulty within 200 attempts and the time limit (30 s; 300 s for Fiendish, decision D23).

| Day | Map | People | Difficulty |
|---|---|---|---|
| Mon | beach-huts-10 | 10 | Easy |
| Tue | crazy-golf-12 | 12 | Medium |
| Wed | pier-14 | 14 | Medium |
| Thu | harbour-15 | 15 | Hard |
| Fri | funfair-16 | 16 | Hard |
| Sat | promenade-18 | 18 | Expert |
| Sun | seafront-20 | 20 | Fiendish |

`tutorial-6` is a hand-made 6-person case. `rect-5x4` and `round-table-10` are test maps that prove the engine doesn't assume a grid.

---

## 2. The web app (`web/`)

Vite + Svelte 5 single-page app, with the board drawn as inline SVG. It's localhost-only in this phase.

```mermaid
flowchart TD
  App[App.svelte<br/>shell · contrast/motion · status region] --> CS[screens/CaseScreen]
  App --> NC[screens/NoCase]
  CS --> B[components/Board<br/>SVG map · roving focus · arrows/H/F/?]
  CS --> MS[components/MoveSheet<br/>Honest / Fiddler · Not proven yet · Why not?]
  CS --> CL[components/ClueList<br/>scope highlight]
  CS --> AC[components/AskClem<br/>3-level hints]
  CS --> GM[game/model.ts]
  GM --> EN[lib/engine.ts → engine/src/index.ts]
  CS --> ST[lib/storage.ts]
  CS --> CK[lib/clock.ts]
  App --> DT[lib/dates.ts<br/>UK 'today' · case number · dev override]
  ST --> SK[lib/streak.ts<br/>pure function of results]
```

### Layers

| Layer | Files | Notes |
|---|---|---|
| **Engine boundary** | `lib/engine.ts` | re-exports `engine/src/index.ts`. A test forbids importing engine internals |
| **Game model** | `game/model.ts`, `lib/load.ts` | `attempt(mark)` accepts only engine-proven marks. A blocked move returns a "Why not?" that never reveals an arrangement (D14). `askHint` steps through 3 levels (D15). `restoreState` replays a saved game through the engine, so a tampered save can't skip proofs |
| **Pure logic** | `lib/dates.ts`, `streak.ts`, `share.ts`, `clock.ts`, `storage.ts`, `boardLayout.ts` | all unit-tested with no DOM |
| **Components** | `components/*`, `screens/*` | Svelte 5 runes. Copy comes only from `copy/` |
| **Design** | `DESIGN.md`, `app.css` | tokens; high contrast (setting or `prefers-contrast`); reduced motion (setting or `prefers-reduced-motion`); `forced-colors` |

### Key behaviours

- **Today** is the `Europe/London` date via `Intl`, so British Summer Time is handled. Cases release at midnight UK. If the date changes mid-game, a banner offers the new case but never takes away the one in progress.
- **Streak:**
  - Only results by case date are stored. The streak itself is computed, never stored.
  - You can play today's case or catch up on yesterday's.
  - One missed day per calendar month is forgiven (D13).
  - Warm-ups and the tutorial never count, and never overwrite a daily result.
- **Storage:**
  - Namespaced `localStorage`. The dev date override gets its own namespace.
  - A session's own writes always win over stale stored data, so a full disk can't make a solve vanish.
  - Corrupt data is salvaged entry by entry, and the first backup is kept.
  - Export and import are supported.
- **Board fit:**
  - People are ≥ 56 px apart with ≥ 44 px tap targets.
  - Labels never overlap.
  - When space runs out, the clue panel collapses first, then the board scrolls. People never shrink.
  - A test lays out **every map** at 320×568, 390×664 and 390×844.
- **Accessibility:**
  - Nothing is shown by colour alone: Honest is an outlined circle, Fiddler a filled diamond, always with the word.
  - The board is one tab stop. Arrow keys move along drawn links, and a test proves every person is reachable on every map.
  - A single app-wide `role="status"` region handles announcements.
  - The browser tests run an axe accessibility scan.
- **Anti-cheat** is deliberately light. The answer ships inside the case file, which is acceptable for a free daily game with no leaderboard yet. Future cases would stay unpublished via a daily deploy (designed, not built).

---

## 3. Testing

| Suite | Where | What it covers |
|---|---|---|
| Engine unit + property | `engine/test` (262) | every clue kind on two map shapes. Move checker soundness. Ladder levels. Replay metrics pinned by hand derivations. Generator determinism (byte-identical regeneration). Independent brute-force fairness oracle. Every committed case re-verified. Banned words. Browser-safety guard |
| Web unit + component | `web/test` (291) | UK dates across both BST changes. Streak edge cases (month and year boundaries, catch-up). Storage failure modes (quota, private mode, corrupt data, tampered saves). Share text. Board layout over every map. Keyboard reachability. Components via Testing Library |
| End to end | `web/e2e` (Playwright) | plays the real Monday case start to finish with a reload halfway. Blocked move → Why not?. Production strips `?date=`. Tap targets. axe scan |
| Performance | `engine/bench` | move check ≤ 50 ms and worst-case hint ≤ 200 ms at 6× CPU throttle in Chromium |

Most tests were written before the code they cover (TDD). Reviewers also mutation-checked several suites by breaking the code on purpose and confirming the tests failed.

---

## 4. Decisions and where to look

Every non-obvious call is in **[decisions.md](decisions.md)**, with its evidence and what it costs if wrong. The ones that shape the architecture most:

| # | Decision |
|---|---|
| D2 | No AI at play time. Cases are generated by code and verified by a solver |
| D3 | One TypeScript engine for both the generator and the browser |
| D10 | Vite + Svelte 5 single-page app, inline SVG board |
| D11 | Localhost only for now. Cloudflare hosting and the daily publish are designed but deferred |
| D13 | Streak computed from results by date. Catch-up and monthly forgiveness |
| D14 | "Why not?" never reveals an arrangement |
| D23 | Sunday generation may take up to 5 minutes, offline |
| D24 | No visible timer during play |

## 5. Known gaps

- **Not built yet:** the solved screen with share card and replay, the tutorial and warm-up, settings, the final polish pass, and linting.
- **Under reconsideration:** the counting-clue framing feels more like a logic puzzle than detective work. The engine handles any true/false logic, so a more story-like setting can reuse it.
- **Not built:** deployment, accounts, cross-device streaks and global stats. These come in later phases, planned on Cloudflare and Supabase.
