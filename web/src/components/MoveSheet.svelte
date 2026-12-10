<script lang="ts">
  import { UI } from "../copy/ui.ts";
  import { shrugLines, whyNot as whyNotLine, whyNotClues } from "../copy/clem.ts";
  import type { Status } from "../lib/engine.ts";
  import type { Person, WhyNot } from "../game/model.ts";
  import { announce } from "../lib/announce.svelte.ts";
  import Clem from "./Clem.svelte";

  let {
    person,
    blocked,
    whyNotOpen,
    onmark,
    onwhynot,
    onclose,
    said = [],
  }: {
    person: Person;
    blocked: WhyNot | null;
    whyNotOpen: boolean;
    /** D25: the visible clues Why not? refers to, listed in the sheet (which may cover the clue panel). */
    said?: { person: Person; text: string }[];
    onmark: (status: Status) => void;
    onwhynot: () => void;
    onclose: () => void;
  } = $props();

  let honest: HTMLButtonElement | undefined = $state();

  // Focus lands on Honest on open, and again whenever the sheet is reused for another
  // person or a blocked move arrives (the body changes in place).
  $effect(() => {
    void person.pos;
    void blocked;
    honest?.focus();
  });

  const whyNotText = $derived(
    blocked === null ? "" : `${whyNotLine(person.name, blocked.couldBe)} ${whyNotClues(person.name, blocked.clueSpeakers.length > 0)}`,
  );

  // Announcements go through the app's single status region; the sheet has no live region.
  $effect(() => {
    if (blocked !== null) announce(UI.notProvenYet);
  });
  $effect(() => {
    if (blocked !== null && whyNotOpen) announce(whyNotText);
  });

  // One calm line, stable while the sheet stays on the same person.
  const shrug = $derived(shrugLines[person.pos % shrugLines.length] as string);

  function onkeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onclose();
    } else if (e.key === "h" || e.key === "H") {
      e.stopPropagation();
      onmark("innocent");
    } else if (e.key === "f" || e.key === "F") {
      e.stopPropagation();
      onmark("guilty");
    }
  }
</script>

<!-- Non-modal: no focus trap, no scrim; the board stays usable and visible. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="sheet" role="dialog" aria-labelledby="sheet-title" tabindex="-1" {onkeydown}>
  <h2 id="sheet-title" class="title">{person.name}<span class="role">, {person.role}</span></h2>

  <div class="marks">
    <button type="button" class="mark" bind:this={honest} onclick={() => onmark("innocent")}>
      <svg class="glyph" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.5" />
      </svg>
      {UI.honest}
    </button>
    <button type="button" class="mark" onclick={() => onmark("guilty")}>
      <svg class="glyph" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
        <path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" fill="currentColor" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" />
      </svg>
      {UI.fiddler}
    </button>
  </div>

  {#if blocked !== null}
    <div class="blocked">
      <Clem expression="shrug" size={48} />
      <div class="words">
        <p class="not-proven">{UI.notProvenYet}</p>
        <p class="shrug">{shrug}</p>
      </div>
    </div>
    <button type="button" class="why" aria-expanded={whyNotOpen} onclick={onwhynot}>{UI.whyNot}</button>
    {#if whyNotOpen}
      <p class="why-text">{whyNotText}</p>
      {#if said.length > 0}
        <!-- Plain text, not announced: the status region speaks only the sentence above. -->
        <!-- A scrollable region must be keyboard-focusable (axe scrollable-region-focusable). -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="said" role="region" aria-label={UI.saidAbout(person.name)} tabindex="0">
          <ul>
            {#each said as s (s.person.pos)}
              <li>
                <span class="who">
                  {#if s.person.emoji}<span aria-hidden="true">{s.person.emoji}</span>{/if}
                  <b>{s.person.name}</b> · {s.person.role}
                </span>
                <span class="said-text">{s.text}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .sheet {
    background: var(--color-surface);
    color: var(--color-ink);
    border-radius: var(--radius-lg);
    box-shadow: var(--elev-1);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    transform-origin: var(--sheet-origin, 50% 0);
    animation: sheet-in var(--dur-sheet) var(--ease-out) both;
  }
  .sheet:focus {
    outline: none;
  }
  .title {
    font-size: var(--text-title);
    line-height: 1.25;
  }
  .role {
    font-family: var(--font-text);
    font-weight: 400;
    color: var(--color-ink-muted);
    font-size: var(--text-body);
  }
  .marks {
    display: flex;
    gap: var(--space-2);
  }
  .mark,
  .why {
    border-radius: var(--radius-md);
    border: var(--border-control) solid var(--color-ink);
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out), background-color var(--dur-state) var(--ease-out);
  }
  .mark {
    flex: 1;
    min-width: 120px;
    min-height: var(--mark-button-height);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    background: var(--color-ink);
    color: var(--color-on-primary);
    font-size: var(--text-clue);
    font-weight: 600;
  }
  .why {
    align-self: flex-start;
    min-height: var(--target-min);
    padding-inline: var(--space-4);
    background: var(--color-surface);
    color: var(--color-ink);
  }
  .mark:active,
  .why:active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .mark:hover {
      background: var(--color-ink-hover);
    }
    .why:hover {
      background: var(--color-sunk);
    }
  }
  .glyph {
    flex: none;
  }
  .blocked {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .words {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .not-proven {
    margin: 0;
    font-size: var(--text-clue);
    font-weight: 600;
  }
  .shrug {
    margin: 0;
    font-size: var(--text-small);
    color: var(--color-ink-muted);
  }
  .why-text {
    margin: 0;
    font-size: var(--text-body);
  }
  /* About three clues tall, then it scrolls inside itself. */
  .said {
    /* Keep its own height in the sheet's column; on a short screen the sheet scrolls, not a squashed list. */
    flex: none;
    max-height: 13.5rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-2) var(--space-3);
    background: var(--color-ground);
    border-radius: var(--radius-md);
  }
  .said ul {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .said li {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .said .who {
    font-size: var(--text-small);
    line-height: 1.3;
    color: var(--color-ink-muted);
  }
  .said .who b {
    color: var(--color-ink);
  }
  .said-text {
    font-size: var(--text-body);
    line-height: 1.45;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  :global([data-contrast="high"]) .sheet {
    border: 2px solid var(--color-ink);
  }
  @keyframes sheet-in {
    from {
      opacity: 0;
      transform: translateY(var(--move-reveal)) scale(0.97);
    }
  }
</style>
