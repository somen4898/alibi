<script lang="ts">
  import { UI } from "../copy/ui.ts";
  import { BOARD_MIN_HEIGHT, TOKEN_R, layoutBoard } from "../game/boardLayout.ts";
  import type { Game } from "../game/model.ts";
  import { VOCAB, type Status } from "../lib/engine.ts";

  type Props = {
    game: Game;
    statusOf: (pos: number) => Status | null;
    highlighted: ReadonlySet<number>;
    selected: number | null;
    onselect: (pos: number) => void;
    onmark: (pos: number, status: Status) => void;
    onhint: () => void;
  };
  const { game, statusOf, highlighted, selected, onselect, onmark, onhint }: Props = $props();

  let box = $state<HTMLDivElement>();
  let boxW = $state(0);
  let boxH = $state(0);
  let current = $state<number | null>(null);
  let ready = $state(false);
  $effect(() => {
    ready = true;
  });

  const layout = $derived(
    layoutBoard({
      points: game.map.layout,
      names: game.map.layout.map((_, pos) => game.people.find((p) => p.pos === pos)?.name ?? ""),
      width: boxW > 0 ? boxW : 390,
      height: boxH > 0 ? boxH : BOARD_MIN_HEIGHT,
    }),
  );
  // Roving tabindex: the board is one tab stop, on the last focused person, else the selected one, else the first.
  const tabStop = $derived(current ?? selected ?? game.people[0]?.pos ?? null);
  const personAt = (pos: number) => game.people.find((p) => p.pos === pos);
  const reduceMotion = () => document.documentElement.dataset["motion"] === "reduce";

  const DIRECTIONS: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };

  /** Linked neighbour that best matches the key; else the nearest person within 60 degrees of it. */
  function neighbourToward(from: number, key: string): number | null {
    const dir = DIRECTIONS[key]!;
    const a = layout.tokens[from]!;
    const cosine = (to: number): number => {
      const b = layout.tokens[to]!;
      const d = Math.hypot(b.cx - a.cx, b.cy - a.cy);
      return d === 0 ? -1 : ((b.cx - a.cx) * dir[0] + (b.cy - a.cy) * dir[1]) / d;
    };
    const linked = game.map.links.flatMap(([p, q]) => (p === from ? [q] : q === from ? [p] : []));
    const inCone = (to: number) => cosine(to) >= 0.5;
    const best = linked.filter(inCone).sort((x, y) => cosine(y) - cosine(x))[0];
    if (best !== undefined) return best;
    const dist = (to: number) => Math.hypot(layout.tokens[to]!.cx - a.cx, layout.tokens[to]!.cy - a.cy);
    const others = layout.tokens.map((_, i) => i).filter((i) => i !== from && inCone(i));
    return others.sort((x, y) => dist(x) - dist(y))[0] ?? null;
  }

  function onkeydown(e: KeyboardEvent, pos: number) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key in DIRECTIONS) {
      e.preventDefault();
      const to = neighbourToward(pos, e.key);
      if (to !== null) box?.querySelector<SVGGElement>(`[data-pos="${to}"]`)?.focus();
      return;
    }
    if (e.repeat) {
      if (["h", "f", "?", "Enter", " "].includes(e.key.toLowerCase())) e.preventDefault();
      return;
    }
    const k = e.key.toLowerCase();
    if (k === "h") onmark(pos, "innocent");
    else if (k === "f") onmark(pos, "guilty");
    else if (e.key === "?") onhint();
    else if (e.key === "Enter" || e.key === " ") onselect(pos);
    else return;
    e.preventDefault();
  }

  function onfocus(e: FocusEvent, pos: number) {
    current = pos;
    (e.currentTarget as SVGGElement).scrollIntoView?.({ block: "nearest", behavior: reduceMotion() ? "instant" : "auto" });
  }

  // Selecting a clue brings its people into view when the board scrolls.
  $effect(() => {
    if (!box || !layout.scrolls || highlighted.size === 0) return;
    const ys = [...highlighted].flatMap((p) => layout.tokens[p]?.cy ?? []);
    if (ys.length === 0) return;
    const top = Math.min(...ys) - TOKEN_R - 12;
    const bottom = Math.max(...ys) + TOKEN_R + 48;
    const behavior = reduceMotion() ? "instant" : "smooth";
    if (top < box.scrollTop) box.scrollTo?.({ top, behavior });
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTo?.({ top: bottom - box.clientHeight, behavior });
  });

  const wave = $derived(`M0 ${layout.seaHeight - 5}${" q6 -4 12 0 q6 4 12 0".repeat(Math.ceil(layout.width / 24))}`);
</script>

<div class="board" class:ready bind:this={box} bind:clientWidth={boxW} bind:clientHeight={boxH}>
  <svg
    viewBox="0 0 {layout.width} {layout.height}"
    width={layout.width}
    height={layout.height}
    role="group"
    aria-label={UI.boardLabel}
  >
    <rect class="sand" x="0" y="0" width={layout.width} height={layout.height} />
    <rect class="sea" x="0" y="0" width={layout.width} height={layout.seaHeight} />
    <path class="tide" d={wave} />

    <g aria-hidden="true">
      {#each game.map.links as [a, b] (`${a}-${b}`)}
        {@const p = layout.tokens[a]}
        {@const q = layout.tokens[b]}
        {#if p && q}
          <line class="link" x1={p.cx} y1={p.cy} x2={q.cx} y2={q.cy} />
        {/if}
      {/each}
    </g>

    {#each layout.tokens as t, pos (pos)}
      {@const person = personAt(pos)}
      {#if person}
        {@const status = statusOf(pos)}
        {@const scoped = highlighted.has(pos)}
        {@const isSelected = selected === pos}
        <g
          class="person"
          class:selected={isSelected}
          role="button"
          tabindex={tabStop === pos ? 0 : -1}
          data-pos={pos}
          aria-label={UI.personLabel(person.name, person.role, status, scoped)}
          aria-expanded={isSelected ? "true" : undefined}
          onclick={() => onselect(pos)}
          onkeydown={(e) => onkeydown(e, pos)}
          onfocus={(e) => onfocus(e, pos)}
        >
          <rect class="hit" x={t.hit.x} y={t.hit.y} width={t.hit.w} height={t.hit.h} />
          <rect class="label-bg" x={t.label.x} y={t.label.y} width={t.label.w} height={t.label.h} rx="4" aria-hidden="true" />
          <g class="face" aria-hidden="true">
            <circle class="disc" class:plain-edge={!scoped} cx={t.cx} cy={t.cy} r={TOKEN_R} />
            {#if scoped}
              <g class="scope-ring">
                <circle class="scope-base" cx={t.cx} cy={t.cy} r={TOKEN_R} />
                <circle class="scope-dash" cx={t.cx} cy={t.cy} r={TOKEN_R} />
              </g>
            {/if}
            {#if isSelected}
              <circle class="keyline" cx={t.cx} cy={t.cy} r="19.5" />
            {/if}
            {#if status === "innocent"}
              <circle class="mark-glyph mark-honest" cx={t.cx} cy={t.cy} r="7.5" />
            {:else if status === "guilty"}
              <polygon
                class="mark-glyph mark-fiddler"
                points="{t.cx},{t.cy - 9.5} {t.cx + 9.5},{t.cy} {t.cx},{t.cy + 9.5} {t.cx - 9.5},{t.cy}"
              />
            {:else}
              <text class="emoji" x={t.cx} y={t.cy} text-anchor="middle" dominant-baseline="central">{person.emoji}</text>
            {/if}
          </g>
          <circle class="focus-ring" cx={t.cx} cy={t.cy} r="26.5" aria-hidden="true" />
          {#snippet words(x: number, anchor: "start" | "middle" | "end")}
            <text class="name" {x} y={t.label.y + 13} text-anchor={anchor}>{person.name}</text>
            {#if status !== null}
              <text class="word" {x} y={t.label.y + 28} text-anchor={anchor}>{VOCAB[status].label}</text>
            {/if}
          {/snippet}
          {#if t.side === "below"}
            {@render words(t.cx, "middle")}
          {:else if t.side === "right"}
            {@render words(t.label.x, "start")}
          {:else}
            {@render words(t.label.x + t.label.w, "end")}
          {/if}
        </g>
      {/if}
    {/each}
  </svg>
</div>

<style>
  .board {
    height: 100%;
    min-height: var(--board-min-height);
    overflow-x: auto;
    overflow-y: auto;
    overscroll-behavior: contain;
    touch-action: manipulation;
    position: relative;
    z-index: var(--z-board);
    background: var(--color-ground);
  }
  svg {
    display: block;
    font-family: var(--font-text);
    -webkit-tap-highlight-color: transparent;
  }
  .sand {
    fill: var(--color-ground);
  }
  .sea {
    fill: var(--color-sea);
  }
  .tide {
    fill: none;
    stroke: var(--color-sea-ink);
    stroke-width: 2;
    stroke-linecap: round;
    transform: translateY(2px);
  }
  .link {
    stroke: var(--color-ink-muted);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-dasharray: 0.1 7;
  }
  .person {
    cursor: pointer;
    outline: none;
  }
  .hit {
    fill: transparent;
  }
  .face {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform var(--dur-press) var(--ease-out);
  }
  .person:active .face {
    transform: scale(0.97);
  }
  .disc {
    fill: var(--color-surface);
    transition: fill var(--dur-state) var(--ease-out);
  }
  .disc.plain-edge {
    stroke: var(--color-ink);
    stroke-width: 2;
  }
  @media (hover: hover) and (pointer: fine) {
    .person:hover .disc {
      fill: var(--color-sunk);
    }
  }
  .scope-ring circle {
    fill: none;
    stroke-width: 4;
  }
  .scope-base {
    stroke: var(--color-accent);
  }
  .scope-dash {
    stroke: var(--color-ink);
    stroke-dasharray: 6 4;
  }
  .selected .disc,
  .selected:hover .disc {
    fill: var(--color-ink);
  }
  .keyline {
    fill: none;
    stroke: var(--color-ground);
    stroke-width: 1;
  }
  .mark-glyph {
    stroke: var(--color-ink);
    stroke-width: 2.5;
    stroke-linejoin: round;
    transform-box: fill-box;
    transform-origin: center;
  }
  .mark-honest {
    fill: none;
  }
  .mark-fiddler {
    fill: var(--color-ink);
  }
  .selected .mark-glyph {
    stroke: var(--color-ground);
  }
  .selected .mark-fiddler {
    fill: var(--color-ground);
  }
  .ready .mark-glyph {
    animation: glyph-in var(--dur-state) var(--ease-out);
  }
  @keyframes glyph-in {
    from {
      opacity: 0;
      transform: scale(0.85);
    }
  }
  .emoji {
    font-size: 20px;
  }
  .focus-ring {
    fill: none;
    stroke: var(--color-focus);
    stroke-width: 3;
    opacity: 0;
  }
  .person:focus-visible .focus-ring {
    opacity: 1;
  }
  .label-bg {
    fill: var(--color-ground);
  }
  .name,
  .word {
    fill: var(--color-ink);
    paint-order: stroke;
    stroke: var(--color-ground);
    stroke-width: 3px;
    stroke-linejoin: round;
  }
  .name {
    font-size: var(--text-map-label);
    font-weight: 700;
  }
  .word {
    fill: var(--color-ink-muted);
    font-size: var(--text-map-mark);
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  :global([data-motion="reduce"]) .face,
  :global([data-motion="reduce"]) .disc {
    transition: none;
  }
  :global([data-motion="reduce"]) .ready .mark-glyph {
    animation: none;
  }
  @media (forced-colors: active) {
    .disc.plain-edge,
    .mark-glyph,
    .scope-dash {
      stroke: CanvasText;
    }
    .mark-fiddler {
      fill: CanvasText;
    }
    .focus-ring {
      stroke: Highlight;
    }
    .selected .disc {
      fill: Highlight;
    }
    .selected .mark-glyph {
      stroke: HighlightText;
    }
    .selected .mark-fiddler {
      fill: HighlightText;
    }
  }
</style>
