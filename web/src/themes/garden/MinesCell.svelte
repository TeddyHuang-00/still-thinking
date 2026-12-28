<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell, spot }: { cell: Cell; spot: number } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  const covered = $derived(cell.kind === 'covered' || flagged)

  const SPROUT = 'M12 18Q12 13 7 10.5Q7 16 12 18Q11.5 11.5 17 7.5Q18 14.5 12 18Z'
  const PENNANT = 'M7.5 3.6L19.5 7.4L7.5 12.4Z'
</script>

<!-- Squares of green paper, glued on by hand, on a sheet of squared paper. A shadow is the
same shape again, a little lower. -->
<span
  class={['cell', { covered, exploded: cell.kind === 'exploded' }]}
  style:--near={cell.kind === 'open' && cell.near > 0 ? `var(--near-${cell.near})` : undefined}
  style:--turn="{((spot * 37) % 7) * 0.45 - 1.35}deg"
  style:--turf="var(--turf-{(spot * 13 + (spot >> 3)) % 4})"
>
  {#if cell.kind === 'open'}
    {#if cell.near > 0}<b>{cell.near}</b>{/if}
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="shade" d="M8.7 5.4L20.7 9.2L8.7 14.2ZM7.8 5H9.8V22.200H7.8Z" />
      <path class="pole" d="M6.4 3H8.6V21.200H6.4Z" />
      <path class="pennant" d={PENNANT} />
      <path class="fold" d="M7.5 3.600L12.6 5.200L11.4 10.800L7.5 12.400Z" />
      {#if cell.kind === 'wrongFlag'}<path class="cross" d="M4 4L20 20M20 4L4 20" />{/if}
    </svg>
  {:else if cell.kind === 'covered'}
    {#if cell.glitter}
      <svg viewBox="-12 -12 24 24">
        <path class="shade" d="M1 -7.500L3.6 -1L10 1.500L3.6 4L1 10.500L-1.6 4L-8 1.500L-1.6 -1Z" />
        <path class="gold" d="M0 -9L2.6 -2.500L9 0L2.6 2.500L0 9L-2.6 2.500L-9 0L-2.6 -2.500Z" />
        <path
          class="bright"
          d="M0 -9L2.6 -2.500L0 0ZM9 0L2.6 2.500L0 0ZM0 9L-2.6 2.500L0 0ZM-9 0L-2.6 -2.500L0 0Z"
        />
      </svg>
    {:else}
      <svg class="sprout" viewBox="0 0 24 24">
        <path class="rim" transform="translate(0.8 1)" d={SPROUT} />
        <path d={SPROUT} />
      </svg>
    {/if}
  {:else}
    <svg viewBox="0 0 24 24">
      <path class="legs" d="M5 9L3 7M4.5 13H2M5.5 17L3.5 19M19 9L21 7M19.5 13H22M18.5 17L20.5 19" />
      <circle class="shade" cx="13" cy="14.8" r="7.5" />
      <circle class="face" cx="12" cy="6.5" r="3.6" />
      <circle class="shell" cx="12" cy="13.5" r="7.5" />
      <path class="wing" d="M12 6A7.5 7.5 0 0 0 12 21Z" />
      <path class="spots" d="M8.5 11h.01M15.5 11h.01M8.7 16.5h.01M15.3 16.5h.01" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: calc(var(--line-width) / -2);
    display: grid;
    place-items: center;
    box-shadow: 0 0 0 0.5px var(--print);
  }

  .covered {
    inset: 0;
    border-radius: 1px 2px 1px 3px;
    background: var(--grain), var(--turf);
    box-shadow: var(--leaf-shadow);
    rotate: var(--turn);
  }

  b {
    color: var(--near);
    font: 400 calc(var(--cell) * 0.68) / 1 var(--font-display);
  }

  svg {
    width: 82%;
    height: 82%;
    overflow: visible;
  }

  /* Cut out, so that a darker sheet shows, and light falls on the lower edge */
  .sprout {
    width: 66%;
    height: 66%;
    fill: var(--sprout);
  }

  .rim {
    fill: #fff;
    opacity: 0.42;
  }

  .shade {
    fill: #0b2417;
    opacity: 0.3;
  }

  .gold {
    fill: #f0b429;
  }

  .bright {
    fill: #ffe58a;
  }

  .pole {
    fill: var(--pole);
  }

  .pennant {
    fill: #d9452f;
  }

  .fold {
    fill: #f0694f;
  }

  .cross {
    fill: none;
    stroke: #fff6e6;
    stroke-width: 3.2;
  }

  .shell {
    fill: #d9452f;
  }

  .wing {
    fill: #ec6148;
  }

  .face {
    fill: #2b2420;
  }

  .legs,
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
    background: var(--grain), #f6b73c;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      filter: brightness(1.08);
    }
  }

  :global(button:active) > .covered {
    box-shadow: none;
    translate: 1px 1.5px;
  }
</style>
