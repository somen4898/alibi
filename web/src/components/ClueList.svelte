<script lang="ts">
  import { untrack } from "svelte";
  import { UI } from "../copy/ui.ts";
  import type { ClueView, Person } from "../game/model.ts";

  type Props = {
    clues: ClueView[];
    people: Person[];
    selected: number | null;
    highlighted: ReadonlySet<number>;
    onselect: (speaker: number | null) => void;
    referenced?: ReadonlySet<number>;
    compact?: boolean;
  };
  let { clues, people, selected, highlighted, onselect, referenced = new Set<number>(), compact = false }: Props = $props();

  const MIN_ROWS = 2;
  let expanded = $state(false);
  // Clues present at mount are not "new". A later arrival animates only if it is on screen when it arrives.
  const seen = untrack(() => new Set(clues.map((c) => c.speaker)));
  const fresh = new Set<number>();

  const person = (pos: number) => people.find((p) => p.pos === pos);
  const shown = $derived(
    compact && !expanded
      ? clues.filter((c, i) => i >= clues.length - MIN_ROWS || referenced.has(c.speaker) || c.speaker === selected)
      : clues,
  );
  const hiddenCount = $derived(clues.length - shown.length);
  const scopeNames = (c: ClueView) => c.scope.flatMap((p) => person(p)?.name ?? []);

  const hasScope = (c: ClueView) => scopeNames(c).length > 0;

  function describedBy(c: ClueView): string | undefined {
    const ids: string[] = [];
    if (c.speaker === selected && hasScope(c)) ids.push(`clue-about-${c.speaker}`);
    if (referenced.has(c.speaker)) ids.push("clue-pointing");
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  $effect.pre(() => {
    for (const c of clues) {
      if (seen.has(c.speaker)) continue;
      seen.add(c.speaker);
      if (shown.some((s) => s.speaker === c.speaker)) fresh.add(c.speaker);
    }
  });

  function reveal(el: HTMLElement, speaker: number) {
    if (fresh.has(speaker)) el.dataset.fresh = "true";
  }

  let listEl: HTMLUListElement | undefined = $state();
  $effect(() => {
    if (referenced.size === 0) return;
    for (const el of listEl?.querySelectorAll<HTMLElement>("[data-referenced]") ?? []) {
      el.scrollIntoView?.({ block: "nearest" });
    }
  });
</script>

<section class="clue-panel" aria-label={UI.clues}>
  {#if shown.length > 0}
  <ul bind:this={listEl}>
    {#each shown as c (c.speaker)}
      {@const p = person(c.speaker)}
      <li use:reveal={c.speaker}>
        <button
          type="button"
          class="clue"
          aria-pressed={c.speaker === selected}
          aria-describedby={describedBy(c)}
          data-scope={highlighted.has(c.speaker) || c.speaker === selected ? "true" : undefined}
          data-referenced={referenced.has(c.speaker) ? "true" : undefined}
          onclick={() => onselect(c.speaker === selected ? null : c.speaker)}
        >
          <span class="who">
            {#if referenced.has(c.speaker)}
              <svg class="claw" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M5.5 1.5 A6 6 0 1 0 10.5 1.5 L8 7 Z" />
              </svg>
            {/if}
            {#if p?.emoji}<span aria-hidden="true">{p.emoji}</span>{/if}
            <b>{p?.name ?? ""}</b> · {p?.role ?? ""}
          </span>
          <span class="text">{c.text}</span>
        </button>
        {#if c.speaker === selected && hasScope(c)}
          <span class="visually-hidden" id="clue-about-{c.speaker}">{UI.about(scopeNames(c))}</span>
        {/if}
      </li>
    {/each}
  </ul>
  {/if}
  {#if compact && (hiddenCount > 0 || expanded)}
    <button type="button" class="toggle" aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
      {expanded ? UI.showFewerClues : UI.showAllClues(clues.length)}
    </button>
  {/if}
  <span class="visually-hidden" id="clue-pointing">{UI.clemPointing}</span>
</section>

<style>
  .clue-panel {
    min-height: 0;
    overflow-y: auto;
    padding: var(--space-2);
    padding-bottom: calc(var(--space-2) + var(--strip-height, 0px));
    background: var(--color-surface);
    border-radius: var(--radius-lg);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li:global([data-fresh="true"]) {
    animation: reveal var(--dur-reveal) var(--ease-out) both;
  }
  @keyframes reveal {
    from {
      opacity: 0;
      transform: translateY(var(--move-reveal));
    }
  }
  .clue,
  .toggle {
    width: 100%;
    min-height: var(--target-min);
    padding: var(--space-2) var(--space-3);
    background: var(--color-surface);
    border: var(--border-control) solid transparent;
    border-radius: var(--radius-md);
    color: var(--color-ink);
    text-align: start;
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out), background-color var(--dur-state) var(--ease-out);
  }
  .clue {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .clue:active,
  .toggle:active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .clue:hover,
    .toggle:hover {
      background: var(--color-sunk);
    }
  }
  .who {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    flex-wrap: wrap;
    font-size: var(--text-small);
    line-height: 1.3;
    color: var(--color-ink-muted);
  }
  .who b {
    color: var(--color-ink);
  }
  .text {
    max-width: 60ch;
    overflow-wrap: anywhere;
    text-wrap: pretty;
    font-size: var(--text-clue);
    line-height: 1.45;
    text-decoration-line: none;
    text-decoration-style: dashed;
    text-decoration-color: transparent;
    text-decoration-thickness: 3px;
    text-underline-offset: 4px;
    transition: text-decoration-color var(--dur-state) var(--ease-out);
  }
  .clue[data-scope="true"] .text {
    text-decoration-line: underline;
    text-decoration-color: var(--color-accent-ink);
  }
  .clue[data-referenced="true"] {
    border-color: var(--color-ink);
  }
  .claw {
    flex: none;
    width: 16px;
    height: 16px;
    fill: var(--color-accent);
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
  .toggle {
    margin-top: var(--space-2);
    border-color: var(--color-ink);
    text-align: center;
    font-size: var(--text-small);
  }
  @media (forced-colors: active) {
    .clue[data-referenced="true"] {
      border-color: CanvasText;
    }
    .clue[data-scope="true"] .text {
      text-decoration-color: CanvasText;
    }
  }
</style>
