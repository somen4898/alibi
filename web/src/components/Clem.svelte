<script lang="ts">
  type Expression = "watching" | "pondering" | "shrug" | "solved";

  let {
    expression,
    size = 48,
    decorative = false,
  }: { expression: Expression; size?: number; decorative?: boolean } = $props();

  const NAVY = "#1E2A44";
  const SAND = "#F6E7C8";
  const CORAL = "#E8603C";
  const W = 3.5;

  const LABEL = {
    watching: "watching",
    pondering: "thinking",
    shrug: "shrugging",
    solved: "delighted",
  } as const;

  const EXPRESSIONS: Expression[] = ["watching", "pondering", "shrug", "solved"];

  // Per-expression geometry for the left side; the right side mirrors it around x = 60.
  // stalk: path from the shell to the eye; eye: centre; look: pupil offset; lid: how far
  // the coral lid covers the eye (0 none); claw: centre and rotation; arm: shell to claw.
  type Pose = {
    stalk: string;
    eye: [number, number];
    look: [number, number];
    lid: number;
    closed: boolean;
    claw: [number, number, number];
    arm: string;
  };
  const POSES: Record<Expression, { left: Pose; right: Pose; mouth: string }> = {
    watching: {
      left: { stalk: "M41 40 L38 26", eye: [38, 17], look: [0, 1], lid: 0, closed: false, claw: [11, 37, -14], arm: "M26 55 L15 44" },
      right: { stalk: "M41 40 L38 26", eye: [38, 17], look: [0, 1], lid: 0, closed: false, claw: [11, 37, -14], arm: "M26 55 L15 44" },
      mouth: "M53 55 Q60 58 67 55",
    },
    pondering: {
      left: { stalk: "M42 40 L41 27", eye: [41, 18], look: [4.5, -1], lid: 3.5, closed: false, claw: [11, 37, -14], arm: "M26 55 L15 44" },
      right: { stalk: "M41 40 L38 25", eye: [38, 16], look: [4.5, -1], lid: 3.5, closed: false, claw: [11, 37, -14], arm: "M26 55 L15 44" },
      mouth: "M54 56 Q62 55 68 52",
    },
    shrug: {
      left: { stalk: "M42 42 Q36 26 26 29", eye: [24, 38], look: [0, 3.5], lid: 3, closed: false, claw: [13, 62, -90], arm: "M24 62 L19 62" },
      right: { stalk: "M42 42 Q36 26 26 29", eye: [24, 38], look: [0, 3.5], lid: 3, closed: false, claw: [13, 62, -90], arm: "M24 62 L19 62" },
      mouth: "M53 58 Q60 53 67 58",
    },
    solved: {
      left: { stalk: "M41 40 L38 26", eye: [38, 17], look: [0, 0], lid: 0, closed: true, claw: [13, 22, 12], arm: "M26 53 L17 31" },
      right: { stalk: "M41 40 L38 26", eye: [38, 17], look: [0, 0], lid: 0, closed: true, claw: [13, 22, 12], arm: "M26 53 L17 31" },
      mouth: "M50 50 H70 Q70 61 60 61 Q50 61 50 50 Z",
    },
  };

  // Gap-open claw: a disc with a wedge bitten out of the top.
  const CLAW = "M-4.5 -7.8 A9 9 0 1 0 4.5 -7.8 L0 -1 Z";
</script>

{#snippet eye(p: Pose)}
  {@const [cx, cy] = p.eye}
  <circle {cx} {cy} r="10" fill={SAND} stroke={NAVY} stroke-width={W} />
  {#if p.closed}
    <path d="M{cx - 5} {cy + 2.5} Q{cx} {cy - 6} {cx + 5} {cy + 2.5}" fill="none" stroke={NAVY} stroke-width="3" stroke-linecap="round" />
  {:else}
    <circle cx={cx + p.look[0]} cy={cy + p.look[1]} r="4.6" fill={NAVY} />
    {#if p.lid > 0}
      {@const dy = p.lid - 5}
      {@const hw = Math.sqrt(100 - dy * dy)}
      <path d="M{cx - hw} {cy + dy} A10 10 0 0 1 {cx + hw} {cy + dy} Z" fill={CORAL} stroke={NAVY} stroke-width="3" stroke-linejoin="round" />
    {/if}
  {/if}
{/snippet}

{#snippet claw(p: Pose)}
  <g data-part="claw" transform="translate({p.claw[0]} {p.claw[1]}) rotate({p.claw[2]})">
    <path d={CLAW} fill={CORAL} stroke={NAVY} stroke-width={W} stroke-linejoin="round" />
  </g>
{/snippet}

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 120 96"
  width={size}
  height={size * 0.8}
  role={decorative ? undefined : "img"}
  aria-label={decorative ? undefined : `Clem the crab, ${LABEL[expression]}`}
  aria-hidden={decorative ? "true" : undefined}
  class="clem"
>
  <!-- legs: three ticks a side -->
  <g stroke={NAVY} stroke-width={W} stroke-linecap="round" fill="none">
    <path d="M23 66 L11 70 M28 74 L18 82 M35 80 L28 90" />
    <path d="M97 66 L109 70 M92 74 L102 82 M85 80 L92 90" />
  </g>

  <!-- the part that changes: stalks, arms, claws, eyes, mouth; all four are stacked and crossfaded -->
  {#each EXPRESSIONS as name (name)}
    {@const pose = POSES[name]}
    <g class="expr" data-expression={name} data-active={name === expression} fill="none">
      <g stroke={NAVY} stroke-width={W} stroke-linecap="round" fill="none">
        <path d={pose.left.stalk} />
        <path d={pose.right.stalk} transform="translate(120 0) scale(-1 1)" />
        <path d={pose.left.arm} />
        <path d={pose.right.arm} transform="translate(120 0) scale(-1 1)" />
      </g>
      {@render claw(pose.left)}
      <g transform="translate(120 0) scale(-1 1)">{@render claw(pose.right)}</g>
    </g>
  {/each}

  <!-- shell, underside, hanky -->
  <ellipse cx="60" cy="60" rx="38" ry="27" fill={CORAL} />
  <path d="M23.7 68 H96.3 A38 27 0 0 1 23.7 68 Z" fill={SAND} />
  <ellipse cx="60" cy="60" rx="38" ry="27" fill="none" stroke={NAVY} stroke-width={W} />
  <path d="M49 38 L60 22 L71 38 Z" fill={SAND} stroke={NAVY} stroke-width={W} stroke-linejoin="round" />
  <circle cx="60" cy="21" r="3.6" fill={SAND} stroke={NAVY} stroke-width="3" />

  {#each EXPRESSIONS as name (name)}
    {@const pose = POSES[name]}
    <g class="expr" data-expression={name} data-active={name === expression} fill="none">
      <path d={pose.mouth} fill={name === "solved" ? NAVY : "none"} stroke={NAVY} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      {@render eye(pose.left)}
      <g transform="translate(120 0) scale(-1 1)">{@render eye(pose.right)}</g>
    </g>
  {/each}
</svg>

<style>
  .clem {
    display: inline-block;
    flex: none;
    vertical-align: middle;
  }
  .expr {
    opacity: 0;
    transition: opacity var(--dur-reveal, 280ms) var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }
  .expr[data-active="true"] {
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    .expr {
      transition: none;
    }
  }
  :global([data-motion="reduce"]) .expr {
    transition: none;
  }
</style>
