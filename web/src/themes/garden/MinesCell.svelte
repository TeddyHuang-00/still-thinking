<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  const covered = $derived(cell.kind === 'covered' || flagged)
</script>

<!-- Grass above, earth below, and beetles that want to be left alone -->
<span
  class={['cell', { covered, exploded: cell.kind === 'exploded' }]}
  style:--near={cell.kind === 'open' && cell.near > 0 ? `var(--near-${cell.near})` : undefined}
>
  {#if cell.kind === 'open'}
    {#if cell.near > 0}<b>{cell.near}</b>{/if}
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="pole" d="M7.5 4V21" />
      <path class="pennant" d="M7.5 3.6Q13.5 3.6 19.5 8Q13.5 12.4 7.5 12.6Z" />
      {#if cell.kind === 'wrongFlag'}<path class="cross" d="M4 4L20 20M20 4L4 20" />{/if}
    </svg>
  {:else if cell.kind === 'covered'}
    {#if cell.glitter}
      <svg viewBox="-12 -12 24 24">
        <path class="gold" d="M0 -9Q1.5 -1.5 9 0Q1.5 1.5 0 9Q-1.5 1.5 -9 0Q-1.5 -1.5 0 -9Z" />
      </svg>
    {:else}
      <svg class="sprout" viewBox="0 0 24 24">
        <path d="M12 18Q12 13 7 10.5Q7 16 12 18Q11.5 11.5 17 7.5Q18 14.5 12 18Z" />
      </svg>
    {/if}
  {:else}
    <svg viewBox="0 0 24 24">
      <path class="legs" d="M5 9L3 7M4.5 13H2M5.5 17L3.5 19M19 9L21 7M19.5 13H22M18.5 17L20.5 19" />
      <circle class="face" cx="12" cy="6.5" r="3.6" />
      <circle class="shell" cx="12" cy="13.5" r="7.5" />
      <path class="line" d="M12 6V21" />
      <path class="spots" d="M8.5 11h.01M15.5 11h.01M8.7 16.5h.01M15.3 16.5h.01" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 27%;
    background: var(--earth);
  }

  .covered {
    background: var(--grass);
    box-shadow: var(--leaf-shadow);
  }

  b {
    color: var(--near);
    font: 600 calc(var(--cell) * 0.62) / 1 var(--font-display);
  }

  svg {
    width: 78%;
    height: 78%;
  }

  .sprout {
    width: 62%;
    height: 62%;
    fill: var(--sprout);
  }

  .gold {
    fill: #ffd95e;
    stroke: #fff8df;
    stroke-width: 1.2;
  }

  .pole {
    fill: none;
    stroke: var(--pole);
    stroke-linecap: round;
    stroke-width: 2.2;
  }

  .pennant {
    fill: #e2553d;
    stroke: #fff6e6;
    stroke-linejoin: round;
    stroke-width: 1;
  }

  .cross {
    fill: none;
    stroke: #fff6e6;
    stroke-linecap: round;
    stroke-width: 3.2;
  }

  .shell {
    fill: #d9452f;
  }

  .face {
    fill: #2b2420;
  }

  .legs,
  .line,
  .spots {
    fill: none;
    stroke: #2b2420;
    stroke-linecap: round;
    stroke-width: 1.5;
  }

  .legs {
    stroke: var(--text);
  }

  .spots {
    stroke-width: 3.4;
  }

  .exploded {
    background: #f6b73c;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      filter: brightness(1.08);
    }
  }

  :global(button:active) > .covered {
    box-shadow: none;
    scale: 0.94;
  }
</style>
