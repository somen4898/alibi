<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { UI } from "./copy/ui.ts";
  import { saveKey, type GameState } from "./game/model.ts";
  import { announce, live } from "./lib/announce.svelte.ts";
  import { addDays, namespaceFor, resolveToday, ukDate } from "./lib/dates.ts";
  import { listCases, loadCase, type Loaded } from "./lib/load.ts";
  import { mediaMatches } from "./lib/media.svelte.ts";
  import { createStore } from "./lib/storage.ts";
  import { withResult, type Result } from "./lib/streak.ts";
  import CaseScreen from "./screens/CaseScreen.svelte";
  import NoCase from "./screens/NoCase.svelte";

  type Props = {
    now?: () => Date;
    fetchFn?: typeof fetch;
    storage?: Storage | null;
    search?: string;
    dev?: boolean;
  };
  let { now = () => new Date(), fetchFn = (i, o) => fetch(i, o), storage = null, search = "", dev = false }: Props = $props();

  // Props are read once: the shell is mounted with fixed inputs.
  const resolved = untrack(() => resolveToday({ now: now(), search, dev }));
  const store = untrack(() => createStore(namespaceFor(resolved.override), storage));
  const settings = $state(store.data().settings);

  const systemReduce = mediaMatches("(prefers-reduced-motion: reduce)");
  const systemContrast = mediaMatches("(prefers-contrast: more)");

  $effect(() => {
    const root = document.documentElement;
    root.dataset.contrast = settings.highContrast || systemContrast.current ? "high" : "normal";
    root.dataset.motion = settings.reduceMotion || systemReduce.current ? "reduce" : "full";
  });

  // ---- routing ----
  type Mode = "daily" | "warmup";
  type View =
    | { kind: "loading" }
    | { kind: "case"; loaded: Loaded; date: string; mode: Mode }
    | { kind: "solved"; date: string }
    | { kind: "nocase"; catchUp: Loaded | null; devLatest: string | null };

  let today = $state(resolved.today);
  let view = $state<View>({ kind: "loading" });
  /** Yesterday's case, while it is loadable and has no result. */
  let yesterday = $state<Loaded | null>(null);
  /** Set when the UK date has moved on past `today`. */
  let newDay = $state<string | null>(null);
  /** The new day whose banner the player closed; it returns on the next day change. */
  let dismissedDay = $state<string | null>(null);
  const showBanner = $derived(newDay !== null && newDay !== dismissedDay);

  /** The real UK date (the dev override pins it). */
  const realToday = () => (resolved.override ? today : ukDate(now()));

  /** After a view change (or closing the banner), focus lands on the view's heading, never on <body>. */
  async function focusCaseHeading() {
    await tick();
    const heading = document.getElementById("case-heading") ?? document.querySelector<HTMLElement>("main h2");
    if (!heading) return;
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    heading.focus();
  }
  let generation = 0;

  async function route() {
    const mine = ++generation;
    const data = store.data();
    // First visit (tutorialSeen false) goes to the tutorial once Task 14 wires it; until then, the case.
    const y = addDays(today, -1);
    if (data.results[today]) {
      yesterday = null;
      view = { kind: "solved", date: today };
      return;
    }
    const [todays, ys] = await Promise.all([
      loadCase(today, fetchFn),
      data.results[y] ? Promise.resolve(null) : loadCase(y, fetchFn),
    ]);
    if (mine !== generation) return;
    yesterday = ys;
    if (todays !== null) {
      view = { kind: "case", loaded: todays, date: today, mode: "daily" };
      return;
    }
    let devLatest: string | null = null;
    if (import.meta.env.DEV && dev) {
      const ids = await listCases(fetchFn);
      if (mine !== generation) return;
      devLatest = ids.filter((id) => id < today).sort().at(-1) ?? null;
    }
    view = { kind: "nocase", catchUp: ys, devLatest };
  }

  function playCatchUp() {
    if (yesterday === null) return;
    view = { kind: "case", loaded: yesterday, date: yesterday.file.id, mode: "daily" };
    yesterday = null;
    void focusCaseHeading();
  }

  async function playDev(id: string) {
    const loaded = await loadCase(id, fetchFn);
    if (loaded !== null) view = { kind: "case", loaded, date: id, mode: "daily" };
  }

  function solved(state: GameState, date: string, mode: Mode) {
    const solvedOn = realToday();
    const seconds = Math.floor(state.elapsedMs / 1000);
    store.clearGame(saveKey(date, mode));
    // D13: a daily case counts on its own day or as yesterday's catch-up, never later (it can be left open past midnight twice).
    if (mode === "daily" && date < addDays(solvedOn, -1)) {
      goToday(solvedOn);
      return;
    }
    // Keyed by the case's own date, never the day it was solved, so a catch-up fills yesterday. Existing results win.
    const result: Result = {
      date,
      solvedOn,
      mode,
      seconds,
      hints: state.hints,
      blocked: state.blocked,
      maxHintLevel: state.maxHintLevel,
    };
    store.update((d) => ({ ...d, results: withResult(d.results, result) }));
    store.logEvent({ at: now().getTime(), caseId: date, elapsedMs: state.elapsedMs, type: "solved", seconds });
    view = { kind: "solved", date };
  }

  // ---- a new UK day: offer it, never interrupt a case in progress ----
  function checkDay() {
    if (resolved.override) return;
    const d = ukDate(now());
    if (d !== today && d !== newDay) {
      newDay = d;
      announce(UI.todayReady);
    }
  }

  async function goToday(day: string | null = newDay) {
    if (day === null) return;
    today = day;
    newDay = null;
    dismissedDay = null;
    view = { kind: "loading" };
    await route();
    void focusCaseHeading();
  }

  function closeBanner() {
    dismissedDay = newDay;
    void focusCaseHeading();
  }

  onMount(() => {
    void route();
    const timer = setInterval(checkDay, 60_000);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkDay);
    };
  });

  const nowMs = () => now().getTime();
</script>

{#snippet readyBanner()}
  <div class="banner">
    <p>{UI.todayReady}</p>
    <button type="button" onclick={() => goToday()}>{UI.playToday}</button>
    <button type="button" class="banner-close" onclick={closeBanner}>{UI.close}</button>
  </div>
{/snippet}

{#snippet catchUpLink()}
  {#if yesterday !== null && view.kind === "case" && view.date === today}
    <button type="button" class="catch-up-link" onclick={playCatchUp}>{UI.catchUpLink}</button>
  {/if}
{/snippet}

<header class="app-header">
  <h1>Whelkwise</h1>
  <button type="button" class="header-button">
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="M5.6 5.6l3.6 3.6M18.4 5.6l-3.6 3.6M5.6 18.4l3.6-3.6M18.4 18.4l-3.6-3.6" />
    </svg>
    <span>{UI.howToPlay}</span>
  </button>
  <button type="button" class="header-button">
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M19 5l-3 3M5 19l3-3M19 19l-3-3" />
    </svg>
    <span>{UI.settings}</span>
  </button>
</header>

<main class="app-main">
  {#if showBanner && view.kind !== "case"}
    {@render readyBanner()}
  {/if}
  {#if view.kind === "loading"}
    <p class="loading" aria-busy="true">{UI.loading}</p>
  {:else if view.kind === "case"}
    {@const c = view}
    {#key `${c.date}:${c.mode}`}
      <CaseScreen
        loaded={c.loaded}
        mode={c.mode}
        {store}
        now={nowMs}
        {today}
        onsolved={(s) => solved(s, c.date, c.mode)}
        banner={showBanner ? readyBanner : undefined}
        extra={catchUpLink}
      />
    {/key}
  {:else if view.kind === "solved"}
    <!-- Task 13 replaces this with the solved screen (rank, share card, replay). -->
    <section class="solved" aria-labelledby="solved-title">
      <h2 id="solved-title">{UI.sorted}</h2>
      <p>{UI.tomorrow}</p>
      {#if view.date !== today && !store.data().results[today]}
        <button type="button" class="primary" onclick={() => void route()}>{UI.playToday}</button>
      {/if}
    </section>
  {:else}
    {@const n = view}
    <NoCase
      oncatchup={n.catchUp && newDay === null ? playCatchUp : null}
      onretry={() => {
        view = { kind: "loading" };
        void route();
      }}
      devLatest={n.devLatest ? { id: n.devLatest, onplay: () => void playDev(n.devLatest!) } : null}
    />
  {/if}
</main>

<div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{live.text}</div>

<style>
  .app-main {
    display: flex;
    flex-direction: column;
  }
  /* The banner takes the case line's slot: in the layout, never over anything. */
  .banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    min-height: 56px;
    margin: 0 var(--space-2) var(--space-2);
    padding: var(--space-1) var(--space-1) var(--space-1) var(--space-4);
    background: var(--color-surface);
    border-radius: var(--radius-lg);
    animation: banner-in var(--dur-sheet) var(--ease-out) both;
  }
  /* One row when there's room; on a phone the line sits above its two buttons rather than squeezing into a column. */
  .banner p {
    flex: 1 1 14rem;
    margin: 0;
    padding-block: var(--space-1);
    font-weight: 700;
  }
  .banner > button:first-of-type {
    margin-inline-start: auto;
  }
  .banner button {
    white-space: nowrap;
  }
  .banner .banner-close {
    background: var(--color-surface);
    color: var(--color-ink);
  }
  .banner button,
  .primary {
    min-height: var(--target-min);
    padding: 0 var(--space-4);
    background: var(--color-ink);
    color: var(--color-on-primary);
    border: var(--border-control) solid var(--color-ink);
    border-radius: var(--radius-md);
    font-weight: 700;
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out);
  }
  .primary {
    min-height: 48px;
  }
  .banner button:active,
  .primary:active,
  .catch-up-link:active {
    transform: scale(0.97);
  }
  @keyframes banner-in {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
  }
  .catch-up-link {
    min-height: var(--target-min);
    padding: 0;
    background: none;
    border: 0;
    color: var(--color-ink);
    font-size: var(--text-small);
    font-weight: 700;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
    touch-action: manipulation;
  }
  .loading {
    margin: var(--space-7) auto;
    color: var(--color-ink-muted);
  }
  .solved {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-8) var(--space-5);
    text-align: center;
  }
  .solved h2 {
    font-size: var(--text-heading);
  }
  .solved p {
    margin: 0;
  }
</style>
