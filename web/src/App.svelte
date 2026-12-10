<script lang="ts">
  import { untrack } from "svelte";
  import { UI } from "./copy/ui.ts";
  import { live } from "./lib/announce.svelte.ts";
  import { namespaceFor, resolveToday } from "./lib/dates.ts";
  import { mediaMatches } from "./lib/media.svelte.ts";
  import { createStore } from "./lib/storage.ts";

  type Props = {
    now?: () => Date;
    fetchFn?: typeof fetch;
    storage?: Storage | null;
    search?: string;
    dev?: boolean;
  };
  let { now = () => new Date(), storage = null, search = "", dev = false }: Props = $props();

  // Props are read once: the shell is mounted with fixed inputs.
  const store = untrack(() => createStore(namespaceFor(resolveToday({ now: now(), search, dev }).override), storage));
  const settings = $state(store.data().settings);

  const systemReduce = mediaMatches("(prefers-reduced-motion: reduce)");
  const systemContrast = mediaMatches("(prefers-contrast: more)");

  $effect(() => {
    const root = document.documentElement;
    root.dataset.contrast = settings.highContrast || systemContrast.current ? "high" : "normal";
    root.dataset.motion = settings.reduceMotion || systemReduce.current ? "reduce" : "full";
  });
</script>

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

<main class="app-main"></main>

<div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{live.text}</div>
