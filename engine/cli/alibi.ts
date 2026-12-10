import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { fromJSON, toJSON, verifyCase } from "../src/case.ts";
import { GenerationError, generateCase } from "../src/generate.ts";
import { parseMap, validateMap } from "../src/map.ts";
import type { MapDef } from "../src/map.ts";
import { FLAVOUR, NAMES, ROLES, SCHEDULE } from "../src/whelk-bay.ts";
import { labelForWeekday } from "../src/rate.ts";

const USAGE = `Usage:
  node cli/alibi.ts check-map <map.json>
  node cli/alibi.ts check <case.json> --maps <dir>
  node cli/alibi.ts generate --from <YYYY-MM-DD> --days <n> (--map <map.json> | --maps <dir>) --out <dir>
  node cli/alibi.ts accept-map <map.json> --weekday <Mon|Tue|Wed|Thu|Fri|Sat|Sun> [--max-ms <n>]`;

class UsageError extends Error {}

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

function checkMap(argv: string[]): number {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true });
  if (positionals.length !== 1) throw new UsageError("check-map needs <map.json>");
  const problems = validateMap(readJson(positionals[0]!));
  console.log(problems.length ? problems.join("\n") : "ok");
  return problems.length ? 1 : 0;
}

function loadMaps(dir: string): Map<string, MapDef> {
  const maps = new Map<string, MapDef>();
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const raw = readJson(join(dir, f));
    if (validateMap(raw).length === 0) {
      const map = parseMap(raw);
      maps.set(map.id, map);
    }
  }
  return maps;
}

function check(argv: string[]): number {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { maps: { type: "string" } },
  });
  if (positionals.length !== 1 || !values.maps) throw new UsageError("check needs <case.json> and --maps <dir>");
  const c = fromJSON(readFileSync(positionals[0]!, "utf8"));
  const map = loadMaps(values.maps).get(c.map);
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

function dailyOptions(date: string, map: MapDef) {
  return {
    id: date,
    map,
    target: labelForWeekday(date),
    seed: date,
    names: NAMES,
    roles: ROLES.map((r) => r.id),
    flavour: FLAVOUR,
  };
}

function generate(argv: string[]): number {
  const { values } = parseArgs({
    args: argv,
    options: {
      from: { type: "string" },
      days: { type: "string" },
      map: { type: "string" },
      maps: { type: "string" },
      out: { type: "string" },
    },
  });
  const days = Number(values.days);
  if (!values.from || !values.out || !Number.isInteger(days) || days < 1 || !values.map === !values.maps)
    throw new UsageError("generate needs --from, --days, --out and exactly one of --map and --maps");
  if (Number.isNaN(Date.parse(`${values.from}T00:00:00Z`))) throw new UsageError(`bad date: ${values.from}`);
  const override = values.map ? parseMap(readJson(values.map)) : undefined;
  const scheduled = values.maps ? loadMaps(values.maps) : undefined;
  mkdirSync(values.out, { recursive: true });
  for (let i = 0; i < days; i++) {
    const date = new Date(Date.parse(`${values.from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
    let map = override;
    if (!map) {
      const id = SCHEDULE[WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()] as keyof typeof SCHEDULE];
      map = scheduled!.get(id);
      if (!map) {
        console.log(`unknown map "${id}" in ${values.maps}`);
        return 1;
      }
    }
    const opts = dailyOptions(date, map);
    let attempts = 0;
    const c = generateCase({ ...opts, onAttempt: (n) => (attempts = n) });
    writeFileSync(join(values.out, `${date}.json`), toJSON(c) + "\n");
    console.log(`${date} ${opts.target} ${attempts}`);
  }
  return 0;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function acceptMap(argv: string[]): number {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { weekday: { type: "string" }, "max-ms": { type: "string" } },
  });
  const maxMs = values["max-ms"] === undefined ? 30_000 : Number(values["max-ms"]);
  if (!(maxMs > 0)) throw new UsageError("--max-ms must be a positive number");
  const weekday = WEEKDAYS.indexOf(values.weekday ?? "");
  if (positionals.length !== 1 || weekday < 0)
    throw new UsageError("accept-map needs <map.json> and --weekday <Mon|Tue|Wed|Thu|Fri|Sat|Sun>");
  const map = parseMap(readJson(positionals[0]!));
  let day = Date.parse("2026-12-14T00:00:00Z");
  while (new Date(day).getUTCDay() !== weekday) day += 86_400_000;
  let accepted = 0;
  let slowest = 0;
  let allFast = true;
  for (let i = 0; i < 8; i++, day += 7 * 86_400_000) {
    const date = new Date(day).toISOString().slice(0, 10);
    const opts = dailyOptions(date, map);
    let attempts = 0;
    const start = performance.now();
    let ok = true;
    try {
      generateCase({ ...opts, onAttempt: (n) => (attempts = n) });
    } catch (e) {
      if (!(e instanceof GenerationError)) throw e;
      ok = false;
    }
    const ms = Math.round(performance.now() - start);
    console.log(`${date} ${opts.target} ${ok ? attempts : "FAIL"} ${ms}ms`);
    if (ok) {
      accepted++;
      if (ms >= maxMs) allFast = false;
    }
    slowest = Math.max(slowest, ms);
  }
  const pass = accepted >= 7 && allFast;
  console.log(`${pass ? "accepted" : "rejected"} ${accepted}/8, slowest ${slowest}ms`);
  return pass ? 0 : 1;
}

const COMMANDS: Record<string, (argv: string[]) => number> = { "check-map": checkMap, check, generate, "accept-map": acceptMap };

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
