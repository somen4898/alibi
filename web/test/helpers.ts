import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Loaded } from "../src/lib/load.ts";
import { loadCase } from "../src/lib/load.ts";

const here = dirname(fileURLToPath(import.meta.url));
const roots = {
  cases: [join(here, "fixtures/cases"), resolve(here, "../../cases")],
  maps: [join(here, "fixtures/maps"), resolve(here, "../../engine/maps")],
};

function find(kind: "cases" | "maps", id: string): string | null {
  for (const dir of roots[kind]) {
    const p = join(dir, `${id}.json`);
    if (existsSync(p)) return p;
  }
  return null;
}

/** A fetch that serves /cases/<id>.json and /maps/<id>.json from disk (fixtures first, then the repo). */
export const diskFetch: typeof fetch = async (input) => {
  const url = String(input);
  const m = /^\/(cases|maps)\/([^/]+)\.json$/.exec(url);
  const path = m ? find(m[1] as "cases" | "maps", m[2]!) : null;
  if (path === null) return new Response("not found", { status: 404 });
  return new Response(readFileSync(path, "utf8"), { status: 200, headers: { "content-type": "application/json" } });
};

export async function loadFromDisk(id: string): Promise<Loaded> {
  const l = await loadCase(id, diskFetch);
  if (l === null) throw new Error(`test case ${id} not found on disk`);
  return l;
}
