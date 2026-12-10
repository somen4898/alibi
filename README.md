# Whelkwise

A free daily deduction puzzle for the browser. Each day there's one case at **Whelk Bay**, a British seaside resort. Everyone on the map is either **Honest** or a **Fiddler** (a cheat, as in "on the fiddle"). You work out which is which from what people say. **Everyone tells the truth, fiddlers included**, and you can only mark someone when the clues prove it. No guessing, ever.

Clem the crab gives hints in three steps when you ask, and never before. Difficulty rises from Monday (Easy) to Sunday (Fiendish).

> **Status: side project, work in progress.** The logic engine is complete and well tested. The web app is playable on localhost, from the case screen through to the board, marks, clue highlighting, hints, "Why not?", save and resume. The solved screen, tutorial and settings aren't built yet. The current framing (counting clues on a seaside map) is being reconsidered in favour of a more detective-like scene. Nothing is deployed.

## Quick start

Needs **Node 26+**.

```sh
# play it locally
cd web
npm install
npm run dev            # open http://localhost:5173/?date=2026-12-14
```

The committed cases run from **2026-12-14** (Monday, Easy) to **2026-12-20** (Sunday, Fiendish). The `?date=YYYY-MM-DD` override works in dev only, uses separate `whelkwise-dev` storage, and is stripped from production builds.

```sh
# everything else
cd engine && npx vitest run && npx tsc -p .          # engine tests + typecheck
cd web && npm test && npm run typecheck              # web unit tests + typecheck
cd web && npx playwright install chromium && npm run test:e2e   # browser tests
cd web && npm run dev:lan                             # HTTPS on your Wi-Fi for phone testing
```

## How it works, in one paragraph

Cases are **generated offline** by a TypeScript engine and committed as JSON. The engine picks the day's map, cast and hidden answer, then adds true clues one at a time until a careful player could solve it step by step. It then proves the case has **exactly one answer** and can be **solved without guessing**, and rates its difficulty. The same engine runs **in the browser**. Every tap asks it "is this mark provable from what's visible?", in about 30 ms at 6× CPU slowdown. No AI and no server are involved at play time.

Full details are in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Repository layout

```
engine/     TypeScript logic engine (no runtime dependencies) + CLI
  src/        maps, clues, move checker, hint ladder, rating, generator, Whelk Bay text
  maps/       hand-designed map files (beach huts, pier, funfair, …)
  cli/        alibi.ts: check-map, check, generate, accept-map
  bench/      browser benchmark at 6× CPU throttle
cases/      generated daily cases (one JSON per date) + the tutorial
web/        Vite + Svelte 5 single-page app
  src/game/   game model over the engine (marks, hints, Why not?, save/restore)
  src/lib/    dates (UK time), streak, storage, share text, clock, board layout
  src/components/  Board, MoveSheet, ClueList, AskClem, Clem
  src/screens/     CaseScreen, NoCase
  DESIGN.md   design system ("Painted huts")
docs/       vision, decisions log, research, specs, plans, playtest kit
```

## Engine CLI

Run these from `engine/`:

```sh
node cli/alibi.ts check-map maps/pier-14.json                    # validate a map
node cli/alibi.ts check ../cases/2026-12-14.json --maps maps      # re-verify a case
node cli/alibi.ts generate --from 2026-12-14 --days 7 --maps maps --out ../cases
node cli/alibi.ts accept-map maps/pier-14.json --weekday Wed     # 7 of 8 dates must generate in time
```

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the system fits together
- [docs/vision.md](docs/vision.md): what the game is for, goals and anti-goals
- [docs/decisions.md](docs/decisions.md): every product and technical decision, with evidence
- [docs/playtest.md](docs/playtest.md): how to run a playtest with friends
- [web/DESIGN.md](web/DESIGN.md): the design system
- `docs/research/`: market, naming, stack and setting research
- `docs/superpowers/`: design specs and implementation plans

## How it was built

Built test-first with AI coding agents. Every task had a fresh builder and an independent reviewer. Design and final reviews ran on a larger model. Most of the 550+ tests were written before the code they cover. The decisions log records each call made along the way and what it would cost if it turns out wrong.
