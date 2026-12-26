<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const covered = $derived(['covered', 'flag', 'wrongFlag'].includes(cell.kind))
  // Heavier type for higher numbers: dangerous squares look heavier on the page.
  const weight = $derived(cell.kind === 'open' ? Math.min(900, 350 + cell.near * 150) : 900)
</script>

<span class={['cell', { covered, exploded: cell.kind === 'exploded' }]}>
  <span class="tint"></span>
  {#if cell.kind === 'open' && cell.near > 0}
    <span class="mark number" style:font-weight={weight}>{cell.near}</span>
  {:else if cell.kind === 'flag' || cell.kind === 'wrongFlag'}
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

  /* A halftone tint, as a printer would shade an unsolved square. */
  .tint {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at center, var(--mines-accent) 33%, transparent 38%) 0 0 / 4px 4px,
      color-mix(in srgb, var(--mines-accent) 12%, var(--surface));
    opacity: 0;
    transition: opacity 140ms ease-out var(--reveal-delay, 0ms);
  }

  /* Covering a square again, for a new board, happens at once. */
  .covered .tint {
    opacity: 0.62;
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

  .pennant {
    fill: var(--mines-accent);
    stroke: var(--text);
    stroke-width: 1.4;
    stroke-linejoin: round;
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
      opacity: 0.9;
    }
  }

  :global(button:active) > .covered .tint {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .tint {
      transition-delay: 0ms;
    }
  }
</style>
