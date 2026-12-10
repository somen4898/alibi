# Alibi

A daily deduction game. Work in progress.

## Engine

The case engine lives in `engine/` (Node 26+). Run these from there.

```sh
npx vitest run     # tests
npx tsc -p .       # typecheck
node bench/bench.ts  # benchmark
```

CLI:

```sh
# validate a map: prints "ok", or one problem per line (exit 1)
node cli/alibi.ts check-map maps/rect-5x4.json

# re-verify a case against its map (looked up by id in --maps)
node cli/alibi.ts check ../cases/2026-12-14.json --maps maps

# generate one case per day; target difficulty follows the weekday, seed is the date
node cli/alibi.ts generate --from 2026-12-14 --days 7 --map maps/beach-huts-10.json --out ../cases

# acceptance rule for a map: 8 dates on that weekday must generate (>= 7/8, each < 30 s)
node cli/alibi.ts accept-map maps/beach-huts-10.json --weekday Mon
```
