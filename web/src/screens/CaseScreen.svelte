<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from "svelte";
  import AskClem from "../components/AskClem.svelte";
  import Board from "../components/Board.svelte";
  import Clem from "../components/Clem.svelte";
  import ClueList from "../components/ClueList.svelte";
  import MoveSheet from "../components/MoveSheet.svelte";
  import { useful as USEFUL } from "../copy/clem.ts";
  import { CAPTIONS, UI } from "../copy/ui.ts";
  import {
    askHint,
    attempt,
    createGame,
    isSolved,
    newState,
    remaining,
    restoreState,
    statusOf,
    visibleClues,
    type GameState,
    type HintView,
    type WhyNot,
  } from "../game/model.ts";
  import { announce } from "../lib/announce.svelte.ts";
  import { pauseClock, readClock, startClock, stoppedClock } from "../lib/clock.ts";
  import { caseNumber, isIsoDate, nextUkMidnight, weekdayName } from "../lib/dates.ts";
  import type { Status } from "../lib/engine.ts";
  import type { Loaded } from "../lib/load.ts";
  import type { Store } from "../lib/storage.ts";

  type Props = {
    loaded: Loaded;
    mode: "daily" | "warmup" | "tutorial";
    store: Store;
    now: () => number;
    onsolved: (state: GameState) => void;
    oncaption?: (key: keyof typeof CAPTIONS) => void;
    /** The app's today (it honours the dev override). A case dated before it is a catch-up. */
    today?: string;
    /** While present, replaces the case line (the "Today's case is ready" banner). */
    banner?: Snippet;
    /** Rendered at the end of the case line (the catch-up link). */
    extra?: Snippet;
  };
  const { loaded, mode, store, now, onsolved, oncaption, today, banner, extra }: Props = $props();

  // A case screen is mounted for one case; the app re-keys it to change case.
  const game = untrack(() => createGame(loaded));
  const tutorial = untrack(() => mode === "tutorial");
  const caseId = tutorial ? "tutorial" : game.id;
  let progress = $state<GameState>(untrack(() => (tutorial ? null : restoreState(game, store.loadGame(game.id))) ?? newState(game)));
  let clock = stoppedClock(untrack(() => progress.elapsedMs));
  const elapsed = () => readClock(clock, now());
  let done = false;

  // ---- selection and what Clem is pointing at ----
  let selected = $state<number | null>(null); // the person whose sheet is open
  let blocked = $state<WhyNot | null>(null);
  let whyNotOpen = $state(false);
  let selectedClue = $state<number | null>(null);
  let hint = $state<HintView | null>(null);
  let clemLine = $state<string | null>(null);
  /** The highlight follows whichever of these happened last. */
  let last = $state<"clue" | "hint" | "whyNot" | null>(null);

  const solved = $derived(isSolved(game, progress));
  const clues = $derived(visibleClues(game, progress));
  const left = $derived(remaining(game, progress));
  const none: ReadonlySet<number> = new Set();
  // DESIGN.md: the board's stripe means clue scope and nothing else; hints and Why not? point at clues only.
  const boardHighlight = $derived.by((): ReadonlySet<number> => {
    if (last !== "clue" || selectedClue === null) return none;
    return new Set(clues.find((c) => c.speaker === selectedClue)?.scope ?? []);
  });
  const referenced = $derived.by((): ReadonlySet<number> => {
    if (last === "hint" && hint !== null) return new Set(hint.speakers);
    if (last === "whyNot" && blocked !== null && whyNotOpen) return new Set(blocked.clueSpeakers);
    return none;
  });
  const selectedPerson = $derived(selected === null ? null : (game.people.find((p) => p.pos === selected) ?? null));
  const nameOf = (pos: number) => game.people.find((p) => p.pos === pos)?.name ?? "";

  // ---- events, saving, captions ----
  const base = () => ({ at: now(), caseId, elapsedMs: elapsed() });
  function save() {
    if (tutorial) return;
    store.saveGame(game.id, { ...progress, elapsedMs: elapsed() });
  }
  const captioned = new Set<keyof typeof CAPTIONS>();
  function caption(key: keyof typeof CAPTIONS) {
    if (!oncaption || captioned.has(key)) return;
    captioned.add(key);
    oncaption(key);
  }

  // ---- the case line ----
  const date = isIsoDate(game.id) ? game.id : null;
  const tag = untrack(() => (mode === "warmup" ? UI.warmup : date !== null && today !== undefined && date < today ? UI.catchUp : null));
  const facts = date === null ? null : UI.caseLine(caseNumber(date), weekdayName(date), game.file.difficulty.label);
  let clockNow = $state(untrack(() => now()));
  const countdown = $derived(UI.countdown(nextUkMidnight(new Date(clockNow)).getTime() - clockNow));

  // ---- the clock ----
  onMount(() => {
    if (!tutorial && document.visibilityState === "visible") clock = startClock(clock, now());
    store.logEvent({ ...base(), type: "open" });
    caption("intro");

    const onvisibility = () => {
      if (tutorial || done) return;
      if (document.visibilityState === "hidden") {
        clock = pauseClock(clock, now());
        save();
      } else {
        clock = startClock(clock, now());
        clockNow = now();
      }
    };
    const onpagehide = () => {
      if (!done) save();
    };
    const timer = tutorial ? undefined : setInterval(() => (clockNow = now()), 15_000);
    document.addEventListener("visibilitychange", onvisibility);
    window.addEventListener("pagehide", onpagehide);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onvisibility);
      window.removeEventListener("pagehide", onpagehide);
      // Teardown reads $state as it was before the destroying update (the solve), so a plain flag records it.
      if (!done) save();
    };
  });

  // ---- play ----
  let play: HTMLDivElement | undefined = $state();
  let askSlot: HTMLDivElement | undefined = $state();

  async function focusPerson(pos: number) {
    await tick();
    play?.querySelector<SVGGElement>(`[data-pos="${pos}"]`)?.focus();
  }

  function closeSheet() {
    if (selected === null) return;
    const pos = selected;
    selected = null;
    blocked = null;
    whyNotOpen = false;
    if (last === "whyNot") last = null;
    void focusPerson(pos);
  }

  function selectPerson(pos: number) {
    if (statusOf(game, progress, pos) !== null || solved) return;
    if (selected === pos) return closeSheet();
    clemLine = null;
    selected = pos;
    blocked = null;
    whyNotOpen = false;
    if (last === "whyNot") last = null;
  }

  function mark(pos: number, status: Status) {
    if (solved) return;
    const r = attempt(game, progress, pos, status);
    if (r.outcome.kind === "ignored") return;
    clemLine = null;
    progress = r.state;

    if (r.outcome.kind === "blocked") {
      store.logEvent({ ...base(), type: "blocked", pos, status });
      // Any blocked attempt, from the board or the sheet, opens the sheet for that person (focus on Honest).
      selected = pos;
      blocked = r.outcome.whyNot;
      whyNotOpen = false;
      if (last === "whyNot") last = null;
      save();
      caption("firstBlocked");
      return;
    }

    store.logEvent({ ...base(), type: "mark", pos, status });
    hint = null;
    if (last === "hint" || last === "whyNot") last = null;
    if (selected !== null) {
      selected = null;
      blocked = null;
      whyNotOpen = false;
      void focusPerson(pos);
    }
    if (r.outcome.useful) {
      clemLine = USEFUL;
      announce(USEFUL);
    } else {
      announce(UI.left(remaining(game, progress)));
    }
    if (isSolved(game, progress)) {
      done = true;
      clock = pauseClock(clock, now());
      progress = { ...progress, elapsedMs: clock.elapsedMs };
      caption("done");
      onsolved($state.snapshot(progress) as GameState);
      return;
    }
    save();
    caption("firstMark");
  }

  function ask() {
    if (solved) return;
    clemLine = null;
    const before = progress.hints;
    const r = askHint(game, progress);
    progress = r.state;
    hint = r.hint;
    if (r.hint === null) {
      clemLine = UI.noHint;
      announce(UI.noHint);
      return;
    }
    last = "hint";
    selectedClue = null;
    if (progress.hints > before) store.logEvent({ ...base(), type: "hint", level: r.hint.level });
    save();
    caption("firstHint");
  }

  async function toggleWhyNot() {
    if (blocked === null) return;
    whyNotOpen = !whyNotOpen;
    if (!whyNotOpen) {
      if (last === "whyNot") last = null;
      return;
    }
    last = "whyNot";
    selectedClue = null;
    store.logEvent({ ...base(), type: "whyNot", pos: blocked.pos });
    // On short screens the sheet scrolls inside itself; show the answer, which ends the sheet.
    await tick();
    const sheet = play?.querySelector<HTMLElement>('[role="dialog"]');
    if (sheet) sheet.scrollTop = sheet.scrollHeight;
  }

  function selectClue(speaker: number | null) {
    clemLine = null;
    selectedClue = speaker;
    last = speaker === null ? null : "clue";
    if (speaker !== null) caption("firstClue");
  }

  function onplaykeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && selected !== null) {
      e.preventDefault();
      closeSheet();
    }
  }

  // ---- the sheet sits beside the chosen token, above or below, whichever has more room ----
  let sheetStyle = $state("");
  function placeSheet() {
    if (selected === null || !play) return;
    const token = play.querySelector<SVGGElement>(`[data-pos="${selected}"]`);
    if (!token) return;
    const area = play.getBoundingClientRect();
    const t = token.getBoundingClientRect();
    const gap = 8;
    const x = Math.round(t.left + t.width / 2 - area.left - gap);
    const below = area.bottom - t.bottom;
    const above = t.top - area.top;
    sheetStyle =
      below >= above
        ? `top: ${Math.round(t.bottom - area.top + gap)}px; max-height: ${Math.max(0, Math.round(below - 2 * gap))}px; --sheet-origin: ${x}px 0`
        : `bottom: ${Math.round(area.bottom - t.top + gap)}px; max-height: ${Math.max(0, Math.round(above - 2 * gap))}px; --sheet-origin: ${x}px 100%`;
  }
  $effect(() => {
    void selected;
    void blocked;
    void whyNotOpen;
    placeSheet();
  });

  // Once Clem's strip has docked (and been measured), bring the clue he points at clear of it.
  $effect(() => {
    void hint;
    if (referenced.size === 0 || typeof requestAnimationFrame === "undefined") return;
    // Two frames: the strip's ResizeObserver updates --strip-height after the first.
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() =>
        play?.querySelector<HTMLElement>("[data-referenced]")?.scrollIntoView?.({ block: "nearest" }),
      );
    });
    return () => cancelAnimationFrame(id);
  });

  // ---- fallback order: collapse the clue panel to 2 rows before the board has to scroll ----
  let playHeight = $state(0);
  const CLUE_PANEL_MAX = 200;
  const compact = $derived(playHeight > 0 && playHeight < 360 + CLUE_PANEL_MAX + 8);
</script>

<div class="case-screen">
  {#if banner}
    {@render banner()}
  {:else if !tutorial}
    <p class="case-line" data-testid="case-line">
      {#if facts}<span>{facts}</span>{/if}
      {#if tag}<span class="tag">{tag}</span>{/if}
      <span class="countdown">{UI.newCaseAt} · <span class="num">{countdown}</span></span>
      {#if extra}{@render extra()}{/if}
    </p>
  {/if}

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="play" bind:this={play} bind:clientHeight={playHeight} onkeydown={onplaykeydown} onscrollcapture={placeSheet}>
    <div class="board-slot">
      <Board
        {game}
        statusOf={(pos) => statusOf(game, progress, pos)}
        highlighted={boardHighlight}
        {selected}
        onselect={selectPerson}
        onmark={mark}
        onhint={() => askSlot?.querySelector("button")?.click()}
      />
    </div>
    <!-- Beside the token visually; next to the board in focus order. -->
    {#if selectedPerson}
      <div class="sheet-slot" style={sheetStyle}>
        <MoveSheet
          person={selectedPerson}
          {blocked}
          {whyNotOpen}
          onmark={(status) => mark(selectedPerson.pos, status)}
          onwhynot={toggleWhyNot}
          onclose={closeSheet}
        />
      </div>
    {/if}
    <div class="clue-slot" style:max-height="calc({CLUE_PANEL_MAX}px + var(--strip-height))">
      <ClueList
        {clues}
        people={game.people}
        selected={last === "clue" ? selectedClue : null}
        highlighted={none}
        onselect={selectClue}
        {referenced}
        {compact}
      />
    </div>
  </div>

  <div class="bar">
    <span class="frame"><Clem expression="watching" size={40} decorative /></span>
    <div class="ask-slot" bind:this={askSlot}>
      <AskClem
        {hint}
        names={nameOf}
        onask={ask}
        disabled={solved}
        onclose={() => {
          if (last === "hint") last = null;
        }}
      />
    </div>
    <p class="left">{UI.left(left)}</p>

    {#if clemLine}
      <div class="clem-line" role="group" aria-label={UI.clemStrip}>
        <span class="line-frame"><Clem expression="watching" size={32} decorative /></span>
        <p>{clemLine}</p>
        <button type="button" class="line-close" onclick={() => (clemLine = null)}>{UI.close}</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .case-screen {
    /* Not a flex item that grows: in the auto-height app column that would size it to its content. */
    flex: none;
    display: flex;
    flex-direction: column;
    /* The screen budget is 100dvh; below the 660px minimum the page scrolls and the bar stays docked. */
    height: calc(100dvh - var(--header-height));
    /* Clem's strip docks over the clue panel; the panel grows by its height so the clue he points at stays visible. */
    min-height: calc(var(--screen-min-height) - var(--header-height) + var(--strip-height));
  }
  .case-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-3);
    min-height: 28px;
    margin: 0;
    padding: 0 var(--space-3) var(--space-1);
    font-size: var(--text-small);
    line-height: 1.4;
    color: var(--color-ink-muted);
  }
  .tag {
    padding: 0 var(--space-2);
    border: var(--border-control) solid var(--color-ink-muted);
    border-radius: var(--radius-sm);
    color: var(--color-ink);
    font-weight: 700;
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
  .play {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: 0 var(--space-2) var(--space-2);
  }
  .board-slot {
    flex: 1 1 0;
    min-height: var(--board-min-height);
    display: flex;
    flex-direction: column;
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  .board-slot > :global(*) {
    flex: 1;
  }
  .clue-slot {
    flex: 0 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .clue-slot > :global(section) {
    flex: 0 1 auto;
    scroll-padding-bottom: var(--strip-height);
    /* Contains (and clips) its visually hidden descriptions, which would otherwise stretch the page. */
    position: relative;
  }
  .sheet-slot {
    position: absolute;
    inset-inline: var(--space-2);
    z-index: var(--z-sheet);
    display: flex;
    flex-direction: column;
  }
  .sheet-slot > :global(.sheet) {
    max-height: 100%;
    overflow-y: auto;
  }
  .bar {
    position: sticky;
    bottom: 0;
    z-index: var(--z-bar);
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--bar-height);
    padding: var(--space-2) var(--space-4) calc(var(--space-2) + env(safe-area-inset-bottom));
    background: var(--color-bar);
    color: var(--color-on-bar);
  }
  .frame,
  .line-frame {
    flex: none;
    display: grid;
    place-items: center;
    border-radius: var(--radius-round);
    background: var(--color-ground);
  }
  .frame {
    width: 48px;
    height: 48px;
  }
  .ask-slot {
    display: contents;
  }
  .left {
    margin: 0 0 0 auto;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .clem-line {
    position: absolute;
    inset-inline: var(--space-2);
    bottom: calc(100% + var(--space-2));
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3);
    background: var(--color-surface);
    color: var(--color-ink);
    border: var(--border-control) solid var(--color-ink);
    border-radius: var(--radius-lg);
    animation: line-in var(--dur-sheet) var(--ease-out) both;
  }
  .line-frame {
    width: 40px;
    height: 40px;
  }
  .clem-line p {
    flex: 1;
    margin: 0;
    font-size: var(--text-clue);
    line-height: 1.35;
    text-wrap: pretty;
  }
  .line-close {
    flex: none;
    min-width: var(--target-min);
    min-height: var(--target-min);
    padding: 0 var(--space-3);
    background: var(--color-surface);
    border: var(--border-control) solid var(--color-ink);
    border-radius: var(--radius-md);
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out);
  }
  .line-close:active {
    transform: scale(0.97);
  }
  @keyframes line-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
</style>
