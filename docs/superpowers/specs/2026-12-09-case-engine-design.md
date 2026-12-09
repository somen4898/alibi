# Case engine: design

Status: draft for approval, 2026-12-09.
Context: `docs/vision.md` (why, goals, anti-goals) and `docs/research/`.

## What this is

The case engine is the logic core of the game, with no UI. It does five things:

1. **Generates** a daily case: the people, who is guilty, and the clue each person carries.
2. **Proves** the case is fair: it has exactly one solution, and it can be solved from start to finish without guessing.
3. **Rates** difficulty, so cases can be scheduled from an easy Monday to a hard Sunday.
4. **Checks moves at play time:** "is this person provably innocent or guilty right now?"
5. **Explains:** it powers step-by-step hints and the after-solve replay of the logic.

The website, Supabase, accounts, share card, mascot, name and setting are **out of scope** here. They get their own design later. The engine is built so those choices don't touch it. The setting only changes words ("floor", "flat", "seat"), never logic.

## How a case plays (the rules the engine enforces)

- The board is a **map** (see "Maps" below) with one person at each position. Each person has a name and a role, and is either **innocent** or **guilty**.
- At the start, one person is revealed, along with their clue.
- The player marks a person innocent or guilty. **The move is accepted only if the visible clues and the existing marks prove it.** A correct, proven mark reveals that person's clue, if they have one.
- An unproven move is rejected, and nothing is revealed about whether it was right. The rejection message is designed with the UI. The engine provides what it needs: whether *any* move is provable right now, and a hint pointing at one.
- **Every clue is true**, whoever says it.
- The case is solved when everyone is marked.

Settled after review (my calls, open to change):

- **The guilty count is hidden.** The player isn't told how many people are guilty, so the move checker and the generator never use the total. Clues may still state counts for a group.
- **Starting people count as marked.** A revealed starting person's status is shown, and it counts as a mark for every proof. `start` is a list: usually one person, sometimes more, for example in the tutorial.
- **Rejections come with a reason.** For any rejected move, the engine can return a **counterexample**: a full innocent/guilty arrangement that fits every visible clue and mark but gives that person the other status. This comes for free from the brute-force check. The UI decides how much of it to show, for example "it's still possible that Ada is guilty while every clue holds".
- **Hand-made cases get checked too.** The CLI has `check <case.json>`, which runs the same verification and rating on a hand-written case such as the tutorial.

For now we keep Clues by Sam's loop: proven marks reveal new clues, and guessing isn't allowed. Mechanics are free to use. Our setting, wording and look are our own (vision, "The game").

## Approaches considered

**Where the logic lives.** The browser must check moves and give hints instantly, so some of the logic has to run in the browser.

- **A. TypeScript for the whole engine (picked).** One codebase runs both offline, to generate cases with Node, and in the browser, to check moves and give hints. Each clue type is written once, so the generator and the game can't disagree.
- **B. Python generator plus a small TypeScript move-checker.** This plays to Python strengths, but every clue type is written twice and kept in sync by shared test files. A drift bug would show up as "the game rejected a move the generator said was provable". That's an anti-goal failure, and only discipline would prevent it.
- **C. Precompute every possible game state in Python and ship lookup tables.** Players can reveal people in any order, so the number of states explodes. Dropped.

A was picked because it removes the chance of drift rather than relying on tests to catch it. The website will be TypeScript anyway. The cost is that the engine is written in the language you're less fluent in.

**How "provable" is decided.**

- **Brute force (picked).** Try every innocent/guilty combination (2^20 ≈ 1M for 20 people) and keep those consistent with the visible clues and marks. A person is provable if they have the same status in every surviving combination. This is simple enough to be obviously correct. Measured on 2026-12-09 in Node 26 on the dev laptop: 1.5–9 ms per check for 20 people with 3–12 count clues. Phone speed is **not yet measured**; the first build step is a benchmark on a real phone.
- **SAT or constraint solver.** Scales to bigger boards but adds a dependency and is harder to trust. Kept as a fallback if the phone benchmark fails, or if boards grow past ~22 people (each extra person doubles the work).

**Phone speed limit (my call):**
- A move check must take ≤ 50 ms, and a level-3 hint ≤ 200 ms, on a mid-range Android phone about 4 years old.
- Hints reuse cheaper checks first: single clues, then pairs. Each check only has to try the combinations for the people that clue covers, so it's far smaller than the full check.
- How to measure: Chrome DevTools with 6× CPU slowdown on the laptop, then confirmed on a real phone.
- If the limit isn't met, switch to the solver fallback before building further.

## Maps (decided: free-form)

The board is not limited to a rectangle. Each case uses a **map**: a hand-designed JSON file in a small, reusable catalogue, for example a dinner table, a train carriage, a village or an apartment block. A map defines:

- **`positions`**: 8–20 places, each with an id, a drawing position (x, y) and an optional label. The limit of 20 keeps the brute-force check fast; 22 is the hard ceiling.
- **`neighbours`**: which positions are next to each other, listed explicitly. Distance doesn't matter: two seats can neighbour across a table. The UI must **draw** these links, for example as doors, paths or a table edge, because "neighbour" has to be visible, not explained in a glossary (vision priority 1).
- **`groups`**: named sets of positions, such as "the kitchen", "the north side" or "the back carriage". These replace rows, columns, edges and corners. Roles (for example "every cook") are groups made from the roster, not the map.
- **`lines`**: named, ordered sequences of positions, such as "Elm Street from west to east" or "the seats along the window". These are used by `between` and direction clues ("somewhere east of X on Elm Street").

**Map validation** (`check-map <map.json>`) rejects a map that:
- has more than 20 positions
- is disconnected
- has neighbour links pointing at unknown positions
- has a group or line that is empty, has duplicates, or uses unknown positions
- has a line that isn't a path through neighbouring positions

The map catalogue and its art belong to the setting design. The engine ships with two test maps: a 5×4 rectangle and a 10-seat round table. That proves the engine doesn't assume a grid.

## Clues

A clue is **structured data plus rendered text**. It is never free text.

- **`kind` and parameters**, for example `{kind: "countInGroup", group: "kitchen", status: "innocent", n: 2}`.
- **`scope`**: the positions the clue talks about. The UI uses it to light up those people when you tap a clue, which addresses vision priority 1 (clear).
- **`test(assignment) → boolean`**: used for every logic check.
- **`text`**: rendered from **hand-written templates** with several phrasings per kind. A seeded random choice picks the phrasing, so the same case always renders the same text.

Clue kinds for the first version (each needs a truth test, a scope and ≥3 hand-written phrasings):

| Kind | Example meaning |
|---|---|
| `countInGroup` | Exactly N innocent (or guilty) in a group: a map group or a role |
| `countNeighbours` | Person X has exactly N guilty neighbours (neighbours as the map defines them) |
| `memberOfCount` | X is one of exactly N guilty in a group |
| `compareGroups` | More, fewer or as many guilty in group A as in group B |
| `parity` | An odd or even number of guilty in a group or neighbourhood |
| `between` | Exactly N guilty between X and Y along a named line, not counting X and Y |
| `flavour` | No logical content, just character. Hand-written. Counts as "no clue" for logic |

The definitions are fixed and shown in the UI:
- **"Neighbour"** means exactly the links drawn on the map.
- **Numbers are always exact.**

We can add more kinds later. Every kind must pass the per-kind test suite before the generator may use it.

## Difficulty

A **technique ladder** imitates how people reason:

1. **Single clue:** one clue alone, plus current marks, proves someone.
2. **Clue pair:** two clues together prove someone, but neither alone does.
3. **Deep:** it needs three or more clues together, or a case split. Only the full brute-force check proves it.

Replaying a case means always taking the easiest available step. Its rating comes from the hardest step it needed, how many hard steps there were, and how often the player had only one provable move. These map to **Easy, Medium, Hard, Expert, Fiendish**, scheduled through the week. The exact thresholds are tuned by playtest. Research says solver ratings and human feel differ [01 §1.3], so we expect to adjust them.

The ladder also powers **hints**:
- Level 1: "look at these clues", meaning the smallest set of clues that proves someone.
- Level 2: "these clues prove someone in row 2".
- Level 3: names the person and explains which clues prove it.

The **after-solve replay** is the easiest-step path shown step by step.

## Generator

The generator runs offline with Node, seeded by the case date, so the same date always gives the same case.

1. Pick a roster from hand-written name and role lists, and a hidden guilty/innocent answer, within limits on how many are guilty.
2. Reveal one starting person.
3. Repeat until everyone is provable along the path:
   - If nothing is provable, attach a new clue to a person who is already revealable but has no clue yet. The clue must be true for the hidden answer, must create at least one new provable person, and its technique level must fit the target difficulty.
   - Choose among candidate clues at random, using the seed.
4. Give leftover people flavour clues or no clue.
5. **Verify**, and reject the case if any check fails:
   - Exactly one answer is consistent with all clues.
   - A full replay from the start state reaches "everyone marked".
   - Every clue is true for the answer.
   - The rating matches the target.
6. Write the case as JSON (format below).

Generation is just "try until accepted". Speed matters only a little: a week of cases should generate in minutes, not hours.

## Case file (output)

```json
{
  "id": "2026-12-14",
  "version": 1,
  "map": "dinner-table-10",
  "people": [{ "pos": 0, "name": "…", "role": "…" }],
  "start": [0],
  "clues": { "0": { "kind": "countInGroup", "params": {}, "scope": [], "text": "…" } },
  "answer": "base64 or bitmask",
  "difficulty": { "label": "Medium", "metrics": {} }
}
```

The answer ships in the file, because the browser checks moves offline. A player who reads the page source can cheat. That's acceptable for a free daily game. Clues by Sam reportedly works the same way [01 §1.5]. If leaderboards ever need to be cheat-proof, that will need a server check later.

## Testing (TDD, per the project rule)

- **Map validation:** one failing map per rejection rule; both test maps pass.
- **Per clue kind:** truth tests on both test maps, the rectangle and the round table. They cover positions with the fewest and the most neighbours, and every count from 0 to the maximum. Rendering tests check the text mentions the right people.
- **Move checker:** small hand-made cases with known answers, including "nothing provable yet" and "only provable with both clues".
- **Technique ladder:** hand-made cases that need exactly one clue, exactly two, and deep reasoning, each rated correctly.
- **Generator properties** (property-based tests over many seeds):
  - Every accepted case has exactly one answer.
  - The case is replayable to the end.
  - Every clue is true.
  - The same seed gives the same case.
- **Benchmark:** move-check time on a real phone, recorded in the repo.

## Repo layout (proposed)

- `engine/`: a TypeScript package with no dependencies at runtime.
- `engine/test/`: the tests.
- `engine/cli/`: `generate --from 2026-12-14 --days 7 --out cases/`.
- `cases/`: generated JSON, committed so every released case is reviewable.

The web app lives in a separate folder later and imports `engine`.

## Left to the builder

- The test runner and property-testing library.
- The internal data layout, such as bitmasks.
- The exact candidate-clue sampling strategy.
- The initial difficulty thresholds.
- Name and role lists: placeholders now, written properly with the setting.

## Not decided here (separate designs)

- The setting, the map catalogue and its art. The engine only fixes the map format and the 20-position limit.
- Web stack, Supabase schema, share card, mascot, name.
