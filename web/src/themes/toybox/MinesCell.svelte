<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  const covered = $derived(cell.kind === 'covered' || flagged)
</script>

<!-- Little blocks of maple, each in a hollow of the felt -->
<span
  class={[
    'cell',
    { covered, exploded: cell.kind === 'exploded', blank: cell.kind === 'open' && !cell.near },
  ]}
  style:--near={cell.kind === 'open' && cell.near > 0 ? `var(--near-${cell.near})` : undefined}
>
  {#if cell.kind === 'open'}
    {#if cell.near > 0}<b>{cell.near}</b>{/if}
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="shade" d="M8.500 5V21.500M9 5Q15 5 21 9.5Q15 14 9 14.2" />
      <path class="pole" d="M7.500 3.5V20.500" />
      <path class="pennant" d="M7.500 3.6Q13.500 3.6 19.5 8Q13.500 12.4 7.5 12.6Z" />
      <path class="shine" d="M8.800 5Q13 5.2 16.5 7.5" />
      {#if cell.kind === 'wrongFlag'}<path class="cross" d="M4 4L20 20M20 4L4 20" />{/if}
    </svg>
  {:else if cell.kind === 'covered'}
    {#if cell.glitter}<i></i>{/if}
  {:else}
    <svg viewBox="0 0 24 24">
      <circle class="ball" cx="11" cy="14" r="7.5" />
      <path class="ball" d="M14 5.5L18.500 8.5L16.500 11.5L12 8.5Z" />
      <path class="fuse" d="M16.500 6.8Q18 3.5 20.8 4.2" />
      <circle class="spark" cx="21" cy="4.2" r="1.8" />
      <path class="gleam" d="M6.500 13.5Q7 10.5 9.5 9.5" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 22%;
    background: rgb(8 18 12 / 30%);
    box-shadow: inset 0 2px 3px rgb(0 0 0 / 38%);
  }

  .blank {
    background: rgb(8 18 12 / 13%);
    box-shadow: none;
  }

  .covered {
    background: var(--maple);
    box-shadow: var(--block-shadow);
  }

  b {
    color: var(--near);
    font: 700 calc(var(--cell) * 0.64) / 1 var(--font-display);
    text-shadow: 0 1px 1px rgb(0 0 0 / 45%);
  }

  svg {
    width: 78%;
    height: 78%;
  }

  i {
    width: 52%;
    height: 52%;
    border-radius: 50%;
    background:
      radial-gradient(circle at 32% 28%, #fff 0 9%, #ffffff00 24%),
      radial-gradient(circle at 66% 70%, #d6fbff, #2f9fc9 60%, #1c6488);
    box-shadow: 0 2px 2px rgb(60 26 6 / 45%);
  }

  .shade,
  .pole,
  .shine,
  .cross,
  .fuse,
  .gleam {
    fill: none;
    stroke-linecap: round;
    stroke-width: 2.2;
  }

  .shade {
    fill: rgb(60 26 6 / 30%);
    stroke: rgb(60 26 6 / 30%);
    stroke-width: 1.5;
  }

  .pole {
    stroke: #6b4022;
  }

  .pennant {
    fill: #d0402a;
  }

  .shine {
    stroke: #ffb39f;
    stroke-width: 1.3;
  }

  .cross {
    stroke: #3a1d0c;
    stroke-width: 3.2;
  }

  .ball {
    fill: #1f2226;
  }

  .fuse {
    stroke: #d9b27c;
    stroke-width: 1.8;
  }

  .spark {
    fill: #ffb42e;
  }

  .gleam {
    stroke: #aeb7c0;
    stroke-width: 1.8;
  }

  .exploded {
    background: radial-gradient(circle, #ffd257, #e4622b);
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      filter: brightness(1.07);
    }
  }

  :global(button:active) > .covered {
    box-shadow: inset 0 1px 3px rgb(60 26 6 / 50%);
    scale: 0.95;
  }
</style>
