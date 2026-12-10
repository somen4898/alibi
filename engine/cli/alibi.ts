import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { fromJSON, toJSON, verifyCase } from "../src/case.ts";
import { generateCase } from "../src/generate.ts";
import { parseMap, validateMap } from "../src/map.ts";
import type { MapDef } from "../src/map.ts";
import { PLACEHOLDER_NAMES, PLACEHOLDER_ROLES } from "../src/placeholder-cast.ts";
import { labelForWeekday } from "../src/rate.ts";

const USAGE = `Usage:
  node cli/alibi.ts check-map <map.json>
  node cli/alibi.ts check <case.json> --maps <dir>
  node cli/alibi.ts generate --from <YYYY-MM-DD> --days <n> --map <map.json> --out <dir>`;

class UsageError extends Error {}

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

function checkMap(argv: string[]): number {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true });
  if (positionals.length !== 1) throw new UsageError("check-map needs <map.json>");
  const problems = validateMap(readJson(positionals[0]!));
  console.log(problems.length ? problems.join("\n") : "ok");
  return problems.length ? 1 : 0;
}

function check(argv: string[]): number {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { maps: { type: "string" } },
  });
  if (positionals.length !== 1 || !values.maps) throw new UsageError("check needs <case.json> and --maps <dir>");
  const c = fromJSON(readFileSync(positionals[0]!, "utf8"));
  let map: MapDef | undefined;
  for (const f of readdirSync(values.maps).filter((f) => f.endsWith(".json")).sort()) {
    const raw = readJson(join(values.maps, f));
    if (validateMap(raw).length === 0 && parseMap(raw).id === c.map) map = parseMap(raw);
  }
  if (!map) {
    console.log(`unknown map "${c.map}" in ${values.maps}`);
    return 1;
  }
  const r = verifyCase(c, map);
  if (!r.ok) {
    console.log(r.problems.join("\n"));
    return 1;
  }
  console.log(`${r.label} ${JSON.stringify(r.metrics)}`);
  return 0;
}

function generate(argv: string[]): number {
  const { values } = parseArgs({
    args: argv,
    options: {
      from: { type: "string" },
      days: { type: "string" },
      map: { type: "string" },
      out: { type: "string" },
    },
  });
  const days = Number(values.days);
  if (!values.from || !values.map || !values.out || !Number.isInteger(days) || days < 1)
    throw new UsageError("generate needs --from, --days, --map and --out");
  if (Number.isNaN(Date.parse(`${values.from}T00:00:00Z`))) throw new UsageError(`bad date: ${values.from}`);
  const map = parseMap(readJson(values.map));
  mkdirSync(values.out, { recursive: true });
  for (let i = 0; i < days; i++) {
    const date = new Date(Date.parse(`${values.from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
    const target = labelForWeekday(date);
    let attempts = 0;
    const c = generateCase({
      id: date,
      map,
      target,
      seed: date,
      names: PLACEHOLDER_NAMES,
      roles: PLACEHOLDER_ROLES,
      onAttempt: (n) => (attempts = n),
    });
    writeFileSync(join(values.out, `${date}.json`), toJSON(c) + "\n");
    console.log(`${date} ${target} ${attempts}`);
  }
  return 0;
}

const COMMANDS: Record<string, (argv: string[]) => number> = { "check-map": checkMap, check, generate };

const [cmd, ...rest] = process.argv.slice(2);
try {
  const run = cmd === undefined ? undefined : COMMANDS[cmd];
  if (!run) throw new UsageError(cmd === undefined ? "missing command" : `unknown command: ${cmd}`);
  process.exitCode = run(rest);
} catch (e) {
  if (e instanceof UsageError || (e as { code?: string }).code?.startsWith("ERR_PARSE_ARGS")) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    process.exitCode = 2;
  } else throw e;
}
