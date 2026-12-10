<script lang="ts">
  import { tick } from "svelte";
  import { hintLine1, hintLine2, hintLine3 } from "../copy/clem.ts";
  import { UI } from "../copy/ui.ts";
  import type { HintView } from "../game/model.ts";
  import { announce } from "../lib/announce.svelte.ts";
  import Clem from "./Clem.svelte";

  type Props = {
    hint: HintView | null;
    names: (pos: number) => string;
    onask: () => void;
    disabled: boolean;
    onclose?: () => void;
  };
  let { hint, names, onask, disabled, onclose }: Props = $props();

  let open = $state(false);
  let strip: HTMLDivElement | undefined = $state();
  let askButton: HTMLButtonElement | undefined = $state();
  let closeButton: HTMLButtonElement | undefined = $state();

  function lineFor(h: HintView): string {
    const who = h.speakers.map(names);
    if (h.level === 1) return hintLine1(who);
    if (h.level === 2) return hintLine2(who, h.area?.label ?? null);
    return h.pos !== null && h.status !== null ? hintLine3(names(h.pos), h.status, who) : "";
  }
  const line = $derived(hint === null ? "" : lineFor(hint));
  const visible = $derived(open && hint !== null && line !== "");

  // Clem's strip is visual; the one app-root status region speaks the line.
  // `asks` makes a repeated ask (same line again) announce again.
  let asks = $state(0);
  $effect(() => {
    void asks;
    if (visible) announce(line);
  });

  // Keep the clue panel clear of the strip.
  $effect(() => {
    if (!visible || !strip) return;
    const el = strip;
    const set = () => document.documentElement.style.setProperty("--strip-height", `${el.offsetHeight}px`);
    set();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(set);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      document.documentElement.style.setProperty("--strip-height", "0px");
    };
  });

  /** Also called by the case screen for the board's "?" key. */
  export function ask() {
    if (disabled) return;
    open = true;
    asks++;
    onask();
  }

  async function next() {
    asks++;
    onask();
    await tick();
    // "Next hint" disappears at level 3; keep focus inside the strip.
    if (!strip?.contains(document.activeElement)) closeButton?.focus();
  }

  function close() {
    open = false;
    onclose?.();
    askButton?.focus();
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && visible && strip?.contains(document.activeElement)) {
      e.stopImmediatePropagation();
      close();
    }
  }
</script>

<svelte:window onkeydowncapture={onkeydown} />

<div class="ask-clem">
  <button
    bind:this={askButton}
    type="button"
    class="ask"
    aria-disabled={disabled ? "true" : undefined}
    onclick={ask}
  >
    {UI.askClem}
  </button>

  {#if visible && hint}
    <div class="strip" role="group" aria-label={UI.clemStrip} bind:this={strip}>
      <span class="frame"><Clem expression="pondering" size={48} /></span>
      <p>{line}</p>
      <div class="buttons">
        {#if hint.level < 3}
          <button type="button" class="strip-button" onclick={next}>{UI.nextHint}</button>
        {/if}
        <button bind:this={closeButton} type="button" class="strip-button" onclick={close}>{UI.close}</button>
      </div>
    </div>
  {/if}
</div>

<style>
  /* The strip is positioned against the action bar, which must be position: relative. */
  .ask-clem {
    display: contents;
  }
  .ask {
    min-width: var(--target-min);
    min-height: var(--target-min);
    padding: 0 var(--space-4);
    background: var(--color-on-bar);
    color: var(--color-ink);
    border: var(--border-control) solid transparent;
    border-radius: var(--radius-md);
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out);
  }
  .ask:active {
    transform: scale(0.97);
  }
  .ask[aria-disabled="true"] {
    border: var(--border-control) dashed var(--color-ink-muted);
    cursor: default;
  }
  .ask:focus-visible {
    outline-color: var(--color-focus-on-bar);
  }
  .strip {
    position: absolute;
    inset-inline: var(--space-2);
    bottom: calc(100% + var(--space-2));
    z-index: var(--z-bar);
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-3);
    align-items: center;
    padding: var(--space-3);
    background: var(--color-surface);
    color: var(--color-ink);
    border: var(--border-control) solid var(--color-ink);
    border-radius: var(--radius-lg);
    animation: arrive var(--dur-sheet) var(--ease-out) both;
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  .frame {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: var(--radius-round);
    background: var(--color-ground);
  }
  p {
    margin: 0;
    overflow-wrap: anywhere;
    text-wrap: pretty;
    font-size: var(--text-clue);
    line-height: 1.45;
  }
  .buttons {
    grid-column: 1 / -1;
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }
  .strip-button {
    min-width: var(--target-min);
    min-height: var(--target-min);
    padding: 0 var(--space-4);
    background: var(--color-surface);
    border: var(--border-control) solid var(--color-ink);
    border-radius: var(--radius-md);
    touch-action: manipulation;
    transition: transform var(--dur-press) var(--ease-out);
  }
  .strip-button:active {
    transform: scale(0.97);
  }
  @media (prefers-reduced-motion: reduce) {
    .strip {
      animation: none;
    }
  }
</style>
