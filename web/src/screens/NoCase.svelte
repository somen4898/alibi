<script lang="ts">
  import Clem from "../components/Clem.svelte";
  import { UI } from "../copy/ui.ts";

  type Props = {
    /** Opens yesterday's case; null when there is none to catch up on. */
    oncatchup: (() => void) | null;
    /** Checks for today's case again (it may land late, or the network may have dropped). */
    onretry: () => void;
    /** Dev only: the newest listed case before today. */
    devLatest?: { id: string; onplay: () => void } | null;
  };
  const { oncatchup, onretry, devLatest = null }: Props = $props();
</script>

<section class="no-case" aria-labelledby="no-case-line">
  <Clem expression="pondering" size={96} />
  <h2 id="no-case-line" class="line">{UI.noCase}</h2>
  {#if oncatchup}
    <p class="offer">{UI.noCaseCatchUp}</p>
    <button type="button" class="primary" onclick={oncatchup}>{UI.catchUp}</button>
  {/if}
  <button type="button" class="secondary" onclick={onretry}>{UI.lookAgain}</button>
  {#if devLatest}
    <button type="button" class="secondary" onclick={devLatest.onplay}>{UI.devLatest(devLatest.id)}</button>
  {/if}
</section>

<style>
  .no-case {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    padding: var(--space-7) var(--space-5) var(--space-8);
    text-align: center;
  }
  .line {
    max-width: 22ch;
    font-size: var(--text-heading);
    line-height: 1.2;
  }
  .offer {
    margin: 0;
    max-width: 32ch;
    color: var(--color-ink-muted);
  }
  .primary,
  .secondary {
    min-height: 48px;
    min-width: var(--target-min);
    padding: 0 var(--space-5);
    border-radius: var(--radius-md);
    font-weight: 700;
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out), background-color var(--dur-state) var(--ease-out);
  }
  .primary {
    background: var(--color-ink);
    color: var(--color-on-primary);
    border: var(--border-control) solid var(--color-ink);
  }
  .secondary {
    background: var(--color-surface);
    color: var(--color-ink);
    border: var(--border-control) solid var(--color-ink);
  }
  .primary:active,
  .secondary:active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .primary:hover {
      background: var(--color-ink-hover);
    }
    .secondary:hover {
      background: var(--color-sunk);
    }
  }
</style>
