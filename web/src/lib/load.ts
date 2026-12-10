import { parseMap, type CaseFile, type MapDef } from "./engine.ts";

export type Loaded = { file: CaseFile; map: MapDef };

async function getJson(url: string, fetchFn: typeof fetch): Promise<unknown | null> {
  try {
    const res = await fetchFn(url);
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function loadCase(id: string, fetchFn: typeof fetch = fetch): Promise<Loaded | null> {
  const file = (await getJson(`/cases/${encodeURIComponent(id)}.json`, fetchFn)) as CaseFile | null;
  if (typeof file !== "object" || file === null || file.id !== id || typeof file.map !== "string") return null;
  const isObj = (v: unknown): boolean => typeof v === "object" && v !== null;
  if (!Array.isArray(file.people) || !Array.isArray(file.start) || !isObj(file.clues) || Array.isArray(file.clues))
    return null;
  try {
    const raw = await getJson(`/maps/${encodeURIComponent(file.map)}.json`, fetchFn);
    if (raw === null) throw new Error(`map ${file.map} could not be fetched`);
    return { file, map: parseMap(raw) };
  } catch (e) {
    console.error(`case ${id}: map ${file.map} failed to load`, e);
    return null;
  }
}

export async function listCases(fetchFn: typeof fetch = fetch): Promise<string[]> {
  const ids = await getJson("/cases/index.json", fetchFn);
  return Array.isArray(ids) && ids.every((i) => typeof i === "string") ? ids : [];
}
