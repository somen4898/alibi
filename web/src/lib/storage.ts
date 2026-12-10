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
  if (!isObj(d) || d.version !== 1 || !isObj(d.results) || !isObj(d.settings)) return false;
  return (
    typeof d.tutorialSeen === "boolean" &&
    typeof d.settings.highContrast === "boolean" &&
    typeof d.settings.reduceMotion === "boolean" &&
    Object.entries(d.results).every(([k, r]) => validResult(k, r))
  );
}

export function createStore(ns: string, backing: Storage | null): Store {
  const memory = new Map<string, string>();
  const key = (k: string) => `${ns}:v1:${k}`;
  const dataKey = key("data");
  const eventsKey = key("events");
  const gameKey = (id: string) => key(`game:${id}`);

  function read(k: string): string | null {
    try {
      const v = backing?.getItem(k);
      if (typeof v === "string") return v;
    } catch {
      // fall back to memory
    }
    return memory.get(k) ?? null;
  }
  function write(k: string, v: string): void {
    memory.set(k, v);
    try {
      backing?.setItem(k, v);
    } catch {
      // memory copy is authoritative when storage fails
    }
  }
  function remove(k: string): void {
    memory.delete(k);
    try {
      backing?.removeItem(k);
    } catch {
      // ignore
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
    if (validData(parsed)) return parsed;
    write(`${dataKey}.corrupt`, raw);
    return defaults();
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
      update((d) => ({
        ...d,
        results: { ...incoming.results, ...d.results },
        tutorialSeen: d.tutorialSeen || incoming.tutorialSeen,
      }));
      return true;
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
