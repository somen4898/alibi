import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../src/App.svelte";
import { UI } from "../src/copy/ui.ts";
import { diskFetch } from "./helpers.ts";

const NOON_MON = "2026-12-14T12:00:00Z";

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

/** Serves `tiny` under any requested case id (rewriting `id`), 404 for `missing`, maps from disk. */
function fakeFetch(missing: string[] = []): typeof fetch {
  return async (input) => {
    const url = String(input);
    const m = /^\/cases\/([^/]+)\.json$/.exec(url);
    if (m && m[1] === "index") return json(["2026-12-10", "2026-12-14"]);
    if (m) {
      if (missing.includes(m[1]!)) return new Response("not found", { status: 404 });
      const tiny = (await (await diskFetch("/cases/tiny.json")).json()) as Record<string, unknown>;
      return json({ ...tiny, id: m[1] });
    }
    return diskFetch(input);
  };
}

/** Memory storage seeded as a returning player (tutorial seen) in both namespaces. */
function seededStorage(): Storage & { writes: string[] } {
  const m = new Map<string, string>();
  const data = JSON.stringify({
    version: 1,
    results: {},
    settings: { highContrast: false, reduceMotion: false },
    tutorialSeen: true,
  });
  m.set("whelkwise:v1:data", data);
  m.set("whelkwise-dev:v1:data", data);
  const writes: string[] = [];
  return {
    writes,
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      writes.push(k);
      m.set(k, v);
    },
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}

function mountApp(o: { missing?: string[]; at?: string; search?: string; dev?: boolean } = {}) {
  let instant = new Date(o.at ?? NOON_MON);
  const storage = seededStorage();
  render(App, {
    now: () => instant,
    fetchFn: fakeFetch(o.missing),
    storage,
    search: o.search ?? "",
    dev: o.dev ?? false,
  });
  return {
    storage,
    setNow: (iso: string) => (instant = new Date(iso)),
  };
}

const board = () => screen.findByRole("group", { name: UI.boardLabel });

async function solveTiny() {
  const user = userEvent.setup();
  for (const [name, word] of [["Raj", UI.fiddler], ["Ivy", UI.honest]] as const) {
    await user.click(screen.getByRole("button", { name: new RegExp(`^${name},`) }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: word }));
  }
}

describe("app flow", () => {
  it("routes to today's case, with its number and weekday in the case line", async () => {
    mountApp();
    expect(await screen.findByText(/Case 1 · Monday/)).toBeInTheDocument();
    expect(await board()).toBeInTheDocument();
  });

  it("today missing but yesterday present: still setting up, and Catch-up opens yesterday's case", async () => {
    mountApp({ missing: ["2026-12-14"] });
    expect(await screen.findByText(UI.noCase)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: UI.catchUp }));
    await board();
    const line = screen.getByTestId("case-line");
    expect(line).toHaveTextContent("Sunday");
    expect(within(line).getByText(UI.catchUp)).toBeInTheDocument();
  });

  it("both missing: still setting up, and no Catch-up button", async () => {
    mountApp({ missing: ["2026-12-14", "2026-12-13"] });
    expect(await screen.findByText(UI.noCase)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: UI.catchUp })).toBeNull();
  });

  it("offers yesterday's case from the case screen while it has no result", async () => {
    mountApp();
    await board();
    await userEvent.click(await screen.findByRole("button", { name: UI.catchUpLink }));
    expect(await screen.findByText(/Sunday/)).toBeInTheDocument();
    expect(within(screen.getByTestId("case-line")).getByText(UI.catchUp)).toBeInTheDocument();
  });

  it("after midnight a visibility change shows Today's case is ready, without leaving the case", async () => {
    const app = mountApp();
    await board();
    app.setNow("2026-12-15T00:00:30Z");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await screen.findByText(UI.todayReady)).toBeInTheDocument();
    expect(screen.getByRole("group", { name: UI.boardLabel })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Raj,/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: UI.playToday }));
    expect(await screen.findByText(/Case 2 · Tuesday/)).toBeInTheDocument();
  });

  it("solving after midnight without pressing the banner records the real solve day", async () => {
    const app = mountApp();
    await board();
    app.setNow("2026-12-15T00:00:30Z");
    await solveTiny();
    const saved = JSON.parse(app.storage.getItem("whelkwise:v1:data")!) as { results: Record<string, unknown> };
    expect(saved.results["2026-12-14"]).toMatchObject({ date: "2026-12-14", solvedOn: "2026-12-15" });
  });

  it("a case older than yesterday is not recorded; the app moves to today's case", async () => {
    const app = mountApp();
    await board();
    app.setNow("2026-12-16T12:00:00Z");
    await solveTiny();
    expect(await screen.findByText(/Case 3 · Wednesday/)).toBeInTheDocument();
    const saved = JSON.parse(app.storage.getItem("whelkwise:v1:data")!) as { results: Record<string, unknown> };
    expect(saved.results["2026-12-14"]).toBeUndefined();
  });

  it("under the banner, no case stops offering the stale yesterday", async () => {
    const app = mountApp({ missing: ["2026-12-14"] });
    expect(await screen.findByRole("button", { name: UI.catchUp })).toBeInTheDocument();
    app.setNow("2026-12-15T00:00:30Z");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await screen.findByRole("button", { name: UI.playToday })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: UI.catchUp })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: UI.close }));
    expect(screen.getByRole("heading", { level: 2, name: UI.noCase })).toHaveFocus();
  });

  it("the banner closes with a 44px Close, restoring the case line until the next day change", async () => {
    const app = mountApp();
    await board();
    app.setNow("2026-12-15T00:00:30Z");
    document.dispatchEvent(new Event("visibilitychange"));
    await userEvent.click(await screen.findByRole("button", { name: UI.close }));
    expect(screen.queryByRole("button", { name: UI.playToday })).toBeNull();
    expect(screen.getByTestId("case-line")).toHaveTextContent("Monday");
    expect(screen.getByRole("heading", { level: 2, name: /Case 1 · Monday/ })).toHaveFocus();
    document.dispatchEvent(new Event("visibilitychange"));
    expect(screen.queryByRole("button", { name: UI.playToday })).toBeNull();
    app.setNow("2026-12-16T00:00:30Z");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await screen.findByRole("button", { name: UI.playToday })).toBeInTheDocument();
  });

  it("moving to a new case puts focus on its heading", async () => {
    const app = mountApp();
    await board();
    await userEvent.click(await screen.findByRole("button", { name: UI.catchUpLink }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 2, name: /Sunday/ })).toHaveFocus());
    app.setNow("2026-12-15T00:00:30Z");
    document.dispatchEvent(new Event("visibilitychange"));
    await userEvent.click(await screen.findByRole("button", { name: UI.playToday }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 2, name: /Case 2 · Tuesday/ })).toHaveFocus());
  });

  it("?date= in dev loads that date and writes only whelkwise-dev keys", async () => {
    const app = mountApp({ search: "?date=2026-12-16", dev: true });
    expect(await screen.findByText(/Case 3 · Wednesday/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Raj,/ }));
    expect(app.storage.writes.length).toBeGreaterThan(0);
    expect(app.storage.writes.every((k) => k.startsWith("whelkwise-dev:"))).toBe(true);
  });

  it("?date= is ignored outside dev", async () => {
    mountApp({ search: "?date=2026-12-16", dev: false });
    expect(await screen.findByText(/Case 1 · Monday/)).toBeInTheDocument();
  });

  it("solving writes the result under the case's own date and shows Sorted!", async () => {
    const app = mountApp();
    await board();
    const user = userEvent.setup();
    for (const [name, word] of [["Raj", UI.fiddler], ["Ivy", UI.honest]] as const) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name},`) }));
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: word }));
    }
    expect(await screen.findByText(UI.sorted)).toBeInTheDocument();
    const saved = JSON.parse(app.storage.getItem("whelkwise:v1:data")!) as { results: Record<string, unknown> };
    expect(saved.results["2026-12-14"]).toMatchObject({ date: "2026-12-14", solvedOn: "2026-12-14", mode: "daily", hints: 0, blocked: 0 });
    expect(app.storage.getItem("whelkwise:v1:game:2026-12-14")).toBeNull();
  });

  it("a catch-up result is keyed by the catch-up's date, solved today", async () => {
    const app = mountApp({ missing: ["2026-12-14"] });
    await userEvent.click(await screen.findByRole("button", { name: UI.catchUp }));
    await board();
    const user = userEvent.setup();
    for (const [name, word] of [["Raj", UI.fiddler], ["Ivy", UI.honest]] as const) {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${name},`) }));
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: word }));
    }
    await screen.findByText(UI.sorted);
    const saved = JSON.parse(app.storage.getItem("whelkwise:v1:data")!) as { results: Record<string, unknown> };
    expect(Object.keys(saved.results)).toEqual(["2026-12-13"]);
    expect(saved.results["2026-12-13"]).toMatchObject({ date: "2026-12-13", solvedOn: "2026-12-14" });
  });

  it("no case: Look again re-checks and opens today's case once it lands", async () => {
    const missing = ["2026-12-14", "2026-12-13"];
    const fetchFn = fakeFetch(missing);
    render(App, { now: () => new Date(NOON_MON), fetchFn, storage: seededStorage(), search: "", dev: false });
    await userEvent.click(await screen.findByRole("button", { name: UI.lookAgain }));
    expect(await screen.findByText(UI.noCase)).toBeInTheDocument();
    missing.length = 0;
    await userEvent.click(screen.getByRole("button", { name: UI.lookAgain }));
    expect(await screen.findByText(/Case 1 · Monday/)).toBeInTheDocument();
  });

  it("storage that throws on every call: the case still loads and plays", async () => {
    const boom = () => {
      throw new DOMException("denied", "SecurityError");
    };
    const storage = { length: 0, key: boom, getItem: boom, setItem: boom, removeItem: boom, clear: boom } as unknown as Storage;
    render(App, { now: () => new Date(NOON_MON), fetchFn: fakeFetch(), storage, search: "", dev: false });
    await board();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Raj,/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: UI.fiddler }));
    expect(screen.getByRole("button", { name: /^Raj,/ })).toHaveAccessibleName(/Fiddler$/);
  });

  it("a day with a result routes to solved", async () => {
    const storage = seededStorage();
    const result = { date: "2026-12-14", solvedOn: "2026-12-14", mode: "daily", seconds: 60, hints: 0, blocked: 0, maxHintLevel: 0 };
    storage.setItem(
      "whelkwise:v1:data",
      JSON.stringify({ version: 1, results: { "2026-12-14": result }, settings: { highContrast: false, reduceMotion: false }, tutorialSeen: true }),
    );
    render(App, { now: () => new Date(NOON_MON), fetchFn: fakeFetch(), storage, search: "", dev: false });
    expect(await screen.findByText(UI.sorted)).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: UI.boardLabel })).toBeNull();
  });
});

vi.setConfig({ testTimeout: 10_000 });
