import type { Status } from "./engine.ts";
import type { Result } from "./streak.ts";

export type Settings = { highContrast: boolean; reduceMotion: boolean };
export type PlayerData = {
  version: 1;
  results: Record<string, Result>;
  settings: Settings;
  tutorialSeen: boolean;
};
export type GameEvent = { at: number; caseId: string; elapsedMs: number } & (
  | { type: "open" }
  | { type: "mark" | "blocked"; pos: number; status: Status }
  | { type: "whyNot"; pos: number }
  | { type: "hint"; level: 1 | 2 | 3 }
  | { type: "solved"; seconds: number }
);

export type Store = {
  data(): PlayerData;
  update(fn: (d: PlayerData) => PlayerData): PlayerData;
  loadGame(caseId: string): unknown;
  saveGame(caseId: string, state: unknown): void;
  clearGame(caseId: string): void;
  logEvent(e: GameEvent): void;
  events(): GameEvent[];
  exportData(): string;
  importData(text: string): boolean;
  reset(): void;
};

const EVENT_CAP = 5000;

function defaults(): PlayerData {
  return {
    version: 1,
    results: {},
    settings: { highContrast: false, reduceMotion: false },
    tutorialSeen: false,
  };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function validResult(key: string, r: unknown): r is Result {
  if (!isObj(r)) return false;
  const nums = [r.seconds, r.hints, r.blocked, r.maxHintLevel];
  return (
    r.date === key &&
    typeof r.solvedOn === "string" &&
    (r.mode === "daily" || r.mode === "warmup") &&
    nums.every((n) => typeof n === "number" && Number.isFinite(n))
  );
}

function validData(d: unknown): d is PlayerData {
  const { data, clean } = salvage(d);
  return clean && data !== null;
}

// Keeps whatever is valid. `clean` is false if anything was dropped or defaulted.
function salvage(d: unknown): { data: PlayerData | null; clean: boolean } {
  if (!isObj(d)) return { data: null, clean: false };
  const out = defaults();
  let clean = d.version === 1;
  if (isObj(d.results)) {
    for (const [k, r] of Object.entries(d.results)) {
      if (validResult(k, r)) out.results[k] = r;
      else clean = false;
    }
  } else clean = false;
  const st = isObj(d.settings) ? d.settings : {};
  for (const name of ["highContrast", "reduceMotion"] as const) {
    if (typeof st[name] === "boolean") out.settings[name] = st[name];
    else clean = false;
  }
  if (typeof d.tutorialSeen === "boolean") out.tutorialSeen = d.tutorialSeen;
  else clean = false;
  return { data: out, clean };
}

export function createStore(ns: string, backing: Storage | null): Store {
  // A key present here (null = removed) shadows the backing value for this session.
  const memory = new Map<string, string | null>();
  const key = (k: string) => `${ns}:v1:${k}`;
  const dataKey = key("data");
  const eventsKey = key("events");
  const gameKey = (id: string) => key(`game:${id}`);

  function read(k: string): string | null {
    if (memory.has(k)) return memory.get(k) ?? null;
    try {
      const v = backing?.getItem(k);
      if (typeof v === "string") return v;
    } catch {
      // nothing readable
    }
    return null;
  }
  function write(k: string, v: string): boolean {
    memory.set(k, v);
    try {
      if (!backing) return false;
      backing.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  }
  function remove(k: string): void {
    memory.set(k, null);
    try {
      backing?.removeItem(k);
    } catch {
      // tombstone in memory hides it
    }
  }

  function data(): PlayerData {
    const raw = read(dataKey);
    if (raw === null) return defaults();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = undefined;
    }
    const { data, clean } = salvage(parsed);
    if (!clean && read(`${dataKey}.corrupt`) === null) write(`${dataKey}.corrupt`, raw);
    return data ?? defaults();
  }

  function update(fn: (d: PlayerData) => PlayerData): PlayerData {
    const next = fn(data());
    write(dataKey, JSON.stringify(next));
    return next;
  }

  function events(): GameEvent[] {
    const raw = read(eventsKey);
    if (raw === null) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as GameEvent[]) : [];
    } catch {
      return [];
    }
  }

  return {
    data,
    update,
    loadGame(caseId) {
      const raw = read(gameKey(caseId));
      if (raw === null) return null;
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        return null;
      }
    },
    saveGame(caseId, state) {
      write(gameKey(caseId), JSON.stringify(state));
    },
    clearGame(caseId) {
      remove(gameKey(caseId));
    },
    logEvent(e) {
      write(eventsKey, JSON.stringify([...events(), e].slice(-EVENT_CAP)));
    },
    events,
    exportData() {
      return JSON.stringify({ app: "whelkwise", version: 1, data: data() });
    },
    importData(text) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return false;
      }
      if (!isObj(parsed) || parsed.app !== "whelkwise" || parsed.version !== 1) return false;
      if (!validData(parsed.data)) return false;
      const incoming = parsed.data;
      const current = data();
      const next: PlayerData = {
        ...current,
        results: { ...incoming.results, ...current.results },
        tutorialSeen: current.tutorialSeen || incoming.tutorialSeen,
      };
      const prior = memory.has(dataKey) ? memory.get(dataKey) : undefined;
      if (write(dataKey, JSON.stringify(next))) return true;
      if (prior === undefined) memory.delete(dataKey);
      else memory.set(dataKey, prior);
      return false;
    },
    reset() {
      const prefix = `${ns}:v1:`;
      const keys = new Set(memory.keys());
      try {
        for (let i = 0; backing && i < backing.length; i++) {
          const k = backing.key(i);
          if (k) keys.add(k);
        }
      } catch {
        // ignore
      }
      for (const k of keys) if (k.startsWith(prefix)) remove(k);
    },
  };
}
