<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from "svelte";
  import AskClem from "../components/AskClem.svelte";
  import Board from "../components/Board.svelte";
  import { BOARD_MIN_HEIGHT, naturalBoardHeight } from "../game/boardLayout.ts";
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
    saveKey,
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
  const key = untrack(() => saveKey(game.id, mode));
  let progress = $state<GameState>(untrack(() => (tutorial ? null : restoreState(game, store.loadGame(key))) ?? newState(game)));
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
  // D25: the clues Why not? refers to, for the sheet to list (the same visible clues the panel highlights).
  const said = $derived(
    blocked === null
      ? []
      : blocked.clueSpeakers.flatMap((sp) => {
          const c = clues.find((v) => v.speaker === sp);
          const p = game.people.find((q) => q.pos === sp);
          return c && p ? [{ person: p, text: c.text }] : [];
        }),
  );
  const selectedPerson = $derived(selected === null ? null : (game.people.find((p) => p.pos === selected) ?? null));
  const nameOf = (pos: number) => game.people.find((p) => p.pos === pos)?.name ?? "";

  // ---- events, saving, captions ----
  const base = () => ({ at: now(), caseId, elapsedMs: elapsed() });
  function save() {
    if (tutorial) return;
    store.saveGame(key, { ...progress, elapsedMs: elapsed() });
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
    // pagehide also covers the back/forward cache, which may never fire visibilitychange on return.
    const onpagehide = () => {
      if (tutorial || done) return;
      clock = pauseClock(clock, now());
      save();
    };
    const onpageshow = () => {
      if (tutorial || done || document.visibilityState !== "visible") return;
      clock = startClock(clock, now());
      clockNow = now();
    };
    const timer = tutorial ? undefined : setInterval(() => (clockNow = now()), 15_000);
    document.addEventListener("visibilitychange", onvisibility);
    window.addEventListener("pagehide", onpagehide);
    window.addEventListener("pageshow", onpageshow);
    window.addEventListener("resize", placeSheet);
    window.addEventListener("orientationchange", placeSheet);
    window.addEventListener("scroll", placeSheet, { passive: true });
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onvisibility);
      window.removeEventListener("pagehide", onpagehide);
      window.removeEventListener("pageshow", onpageshow);
      window.removeEventListener("resize", placeSheet);
      window.removeEventListener("orientationchange", placeSheet);
      window.removeEventListener("scroll", placeSheet);
      // Teardown reads $state as it was before the destroying update (the solve), so a plain flag records it.
      if (!done) save();
    };
  });

  // ---- play ----
  let play: HTMLDivElement | undefined = $state();
  let askClem: AskClem | undefined = $state();
  let barEl: HTMLDivElement | undefined = $state();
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
    // On short screens the sheet scrolls inside itself: bring the answer's first line to the top of it.
    await tick();
    placeSheet();
    await tick();
    const sheet = play?.querySelector<HTMLElement>('[role="dialog"]');
    const answer = sheet?.querySelector<HTMLElement>(".why-text");
    if (sheet && answer) sheet.scrollTop += answer.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 16;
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

  // ---- the sheet sits beside the chosen token: on the side where it fits, covering the fewest people ----
  let sheetStyle = $state("");
  function placeSheet() {
    if (selected === null || !play) return;
    const token = play.querySelector<SVGGElement>(`[data-pos="${selected}"]`);
    const sheet = play.querySelector<HTMLElement>('[role="dialog"]');
    if (!token) return;
    const box = play.getBoundingClientRect();
    // Never over the docked action bar: on short screens the page scrolls and the bar overlays the play area.
    const barTop = barEl?.getBoundingClientRect().top ?? box.bottom;
    const area = { top: box.top, bottom: Math.min(box.bottom, barTop), left: box.left };
    const t = token.getBoundingClientRect();
    const gap = 8;
    const height = sheet?.scrollHeight ?? 0;
    const others = [...play.querySelectorAll<SVGGElement>("[data-pos]")]
      .filter((el) => el !== token)
      .map((el) => el.getBoundingClientRect());
    const covered = (top: number, bottom: number) => others.filter((r) => r.bottom > top && r.top < bottom).length;
    // Edges the sheet may sit against: flush to the token, or just past a further row on the same side.
    type Spot = { side: "below" | "above"; edge: number; room: number };
    const spots: Spot[] = [
      ...[t.bottom, ...others.map((r) => r.bottom).filter((b) => b > t.bottom)].map(
        (b): Spot => ({ side: "below", edge: b + gap, room: area.bottom - b - 2 * gap }),
      ),
      ...[t.top, ...others.map((r) => r.top).filter((v) => v < t.top)].map(
        (v): Spot => ({ side: "above", edge: v - gap, room: v - area.top - 2 * gap }),
      ),
    ];
    const scored = spots.map((p) => {
      const top = p.side === "below" ? p.edge : p.edge - height;
      return { ...p, fits: p.room >= height, covers: covered(top, top + height), distance: Math.abs(p.edge - (p.side === "below" ? t.bottom : t.top)) };
    });
    // Where it fits: covers the fewest people, then stays closest to the token. Where nothing fits (a short
    // screen, a tall sheet): the most room, and the sheet scrolls inside itself.
    const best = scored.sort((a, b) =>
      a.fits && b.fits
        ? a.covers - b.covers || a.distance - b.distance || b.room - a.room
        : Number(b.fits) - Number(a.fits) || b.room - a.room,
    )[0]!;
    const x = Math.round(t.left + t.width / 2 - area.left - gap);
    const maxHeight = Math.max(0, Math.round(best.room));
    sheetStyle =
      best.side === "below"
        ? `top: ${Math.round(best.edge - box.top)}px; max-height: ${maxHeight}px; --sheet-origin: ${x}px 0`
        : `bottom: ${Math.round(box.bottom - best.edge)}px; max-height: ${maxHeight}px; --sheet-origin: ${x}px 100%`;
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

  // ---- the board takes its natural height (rows at full spacing) and no more; the slack goes to the clues.
  // Fallback order: collapse the clue panel to 2 rows before the board has to scroll. ----
  const boardCap = Math.ceil(naturalBoardHeight(game.map.layout));
  const CLUE_PANEL_COMFORT = 200;
  let playHeight = $state(0);
  const compact = $derived(playHeight > 0 && playHeight < BOARD_MIN_HEIGHT + CLUE_PANEL_COMFORT + 8);

  // ---- Clem's own line docks over the clue panel like the hint strip, so it reserves the same space ----
  let lineEl: HTMLDivElement | undefined = $state();
  $effect(() => {
    if (!lineEl || typeof ResizeObserver === "undefined") return;
    const el = lineEl;
    const root = document.documentElement;
    // Set from the observer (after layout), so it lands after the hint strip's own cleanup.
    const ro = new ResizeObserver(() => root.style.setProperty("--strip-height", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty("--strip-height", "0px");
    };
  });

  function closeLine() {
    clemLine = null;
    askSlot?.querySelector<HTMLButtonElement>("button")?.focus();
  }
</script>

<div class="case-screen">
  {#if banner}
    {@render banner()}
  {:else if !tutorial}
    <div class="case-line" data-testid="case-line">
      {#if facts}<h2 class="facts" id="case-heading" tabindex="-1">{facts}</h2>{/if}
      {#if tag}<span class="tag">{tag}</span>{/if}
      <span class="countdown">{UI.newCaseAt} · <span class="num">{countdown}</span></span>
      {#if extra}{@render extra()}{/if}
    </div>
  {/if}

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="play" bind:this={play} bind:clientHeight={playHeight} onkeydown={onplaykeydown} onscrollcapture={placeSheet}>
    <div class="board-slot" style:flex-basis="{boardCap}px" style:min-height="{Math.min(BOARD_MIN_HEIGHT, boardCap)}px">
      <Board
        {game}
        statusOf={(pos) => statusOf(game, progress, pos)}
        highlighted={boardHighlight}
        {selected}
        onselect={selectPerson}
        onmark={mark}
        onhint={() => askClem?.ask()}
      />
    </div>
    <!-- Beside the token visually; next to the board in focus order. -->
    {#if selectedPerson}
      <div class="sheet-slot" style={sheetStyle}>
        <MoveSheet
          person={selectedPerson}
          {blocked}
          {whyNotOpen}
          {said}
          onmark={(status) => mark(selectedPerson.pos, status)}
          onwhynot={toggleWhyNot}
          onclose={closeSheet}
        />
      </div>
    {/if}
    <div class="clue-slot">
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

  <div class="bar" bind:this={barEl}>
    <span class="frame"><Clem expression="watching" size={40} decorative /></span>
    <div class="ask-slot" bind:this={askSlot}>
      <AskClem
        bind:this={askClem}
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
      <div class="clem-line" role="group" aria-label={UI.clemStrip} bind:this={lineEl}>
        <span class="line-frame"><Clem expression="watching" size={32} decorative /></span>
        <p>{clemLine}</p>
        <button type="button" class="line-close" onclick={closeLine}>{UI.close}</button>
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
  .facts {
    font-family: var(--font-text);
    font-size: var(--text-small);
    font-weight: 400;
    line-height: 1.4;
    color: var(--color-ink-muted);
    text-wrap: nowrap;
  }
  .facts:focus {
    outline: none;
  }
  .facts:focus-visible {
    outline: var(--focus-width) solid var(--color-focus);
    outline-offset: var(--focus-offset);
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
    /* Basis is the board's natural height (set inline); it shrinks toward the 360px minimum only on short screens. */
    flex: 0 1 auto;
    display: flex;
    flex-direction: column;
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  .board-slot > :global(*) {
    flex: 1;
  }
  .clue-slot {
    flex: 1 1 0;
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
