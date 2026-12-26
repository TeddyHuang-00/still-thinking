<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  // Heavier type for higher numbers: dangerous squares look heavier on the page.
  const weight = $derived(cell.kind === 'open' ? Math.min(900, 350 + cell.near * 150) : 900)
</script>

<span
  class={[
    'cell',
    { flagged, covered: cell.kind === 'covered', exploded: cell.kind === 'exploded' },
  ]}
>
  <span class="tint"></span>
  {#if cell.kind === 'covered' && cell.glitter}
    <svg class="mark glitter" viewBox="0 0 24 24">
      <path d="M12 2.5 14.2 9.8 21.5 12 14.2 14.2 12 21.5 9.8 14.2 2.5 12 9.8 9.8Z" />
    </svg>
  {/if}
  {#if cell.kind === 'open' && cell.near > 0}
    <span class="mark number" style:font-weight={weight}>{cell.near}</span>
  {:else if flagged}
    <svg class="mark" viewBox="0 0 24 24">
      <path class="pennant" d="M8.4 4.2 19 8.1 8.4 12.9Z" />
      <path class="pole" d="M7.6 3.4 8.2 20.6M5 20.9l6.6-.5" />
      {#if cell.kind === 'wrongFlag'}
        <path class="cross" d="M3.5 4.5 20.5 20M20.2 4 4 20.4" />
      {/if}
    </svg>
  {:else if cell.kind === 'mine' || cell.kind === 'exploded'}
    <svg class="mark asterisk" viewBox="0 0 24 24">
      <path d="M12 3.5v17M4.6 7.8l14.8 8.4M19.4 7.8 4.6 16.2" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--surface);
    color: var(--text);
  }

  /* A halftone tint, as a printer would shade an unsolved square. The bare edge
     keeps neighbouring squares apart. */
  .tint {
    position: absolute;
    inset: 2px;
    background:
      radial-gradient(circle at center, var(--mines-accent) 33%, transparent 38%) 0 0 / 4px 4px,
      color-mix(in srgb, var(--mines-accent) 12%, var(--surface));
    opacity: 0;
    transition: opacity 140ms ease-out var(--reveal-delay, 0ms);
  }

  /* Covering a square again, for a new board, happens at once. */
  .covered .tint {
    opacity: 0.75;
    transition: none;
  }

  .mark {
    position: relative;
    width: 72%;
    height: 72%;
  }

  .number {
    display: grid;
    place-items: center;
    font-family: var(--font-display);
    font-size: calc(var(--cell) * 0.58);
    line-height: 1;
  }

  svg {
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 2.2;
  }

  .flagged {
    background: var(--mines-accent);
    color: var(--mines-on-accent);
  }

  .flagged .tint {
    transition: none;
  }

  .glitter {
    fill: var(--surface);
    stroke: var(--text);
    stroke-width: 1.6;
    stroke-linejoin: round;
  }

  .pennant {
    fill: currentColor;
    stroke-width: 1.4;
    stroke-linejoin: round;
  }

  /* A wrong flag is outlined and struck through, so it differs by shape too. */
  .flagged:has(.cross) {
    background: var(--surface);
    color: var(--mines-accent);
  }

  .cross {
    stroke: var(--danger);
    stroke-width: 3;
  }

  .asterisk {
    stroke-width: 4;
  }

  .exploded {
    background: var(--danger);
    color: var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered .tint {
      opacity: 1;
    }
  }

  :global(button:active) > .covered .tint {
    opacity: 0.45;
  }

  @media (prefers-reduced-motion: reduce) {
    .tint {
      transition-delay: 0ms;
    }
  }
</style>
