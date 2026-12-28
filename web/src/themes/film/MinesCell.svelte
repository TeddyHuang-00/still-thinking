<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  const covered = $derived(cell.kind === 'covered' || flagged)
</script>

<!-- A photo that develops square by square. Its paper is grey until then. -->
<span
  class={['cell', cell.kind, { covered, dim: cell.kind === 'open' && cell.near > 0 }]}
  style:--ink={cell.kind === 'open' && cell.near > 0 ? `var(--near-${cell.near})` : undefined}
>
  {#if cell.kind === 'open'}
    {#if cell.near > 0}<b>{cell.near}</b>{/if}
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="wax" d="M4.5 5.500Q10.5 10 19 19.5M18.800 4.7Q11.500 11 5.2 19.3" />
      {#if cell.kind === 'wrongFlag'}<path
          class="wax undo"
          d="M2.5 13Q7 9.500 11.500 12.4T21.5 11"
        />{/if}
    </svg>
  {:else if cell.kind === 'covered'}
    {#if cell.glitter}<i></i>{/if}
  {:else}
    <!-- An eye that the flash made red -->
    <svg viewBox="0 0 24 24">
      <path class="eye" d="M1.5 12Q12 1.500 22.5 12Q12 22.500 1.5 12Z" />
      <circle class="iris" cx="12" cy="12" r="5.4" />
      <circle class="pupil" cx="12" cy="12" r="3.5" />
      <circle class="flash" cx="10.4" cy="10.2" r="1.3" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }

  /* Whatever is on the photo, its digits have to stand out. */
  .dim,
  .mine {
    background: rgb(12 9 7 / 44%);
  }

  .covered {
    background: var(--blank);
    box-shadow:
      inset 1px 1px 0 var(--blank-light),
      inset -1px -1px 0 var(--blank-dark);
  }

  .exploded {
    background: radial-gradient(
      circle,
      #fff3c0 0 12%,
      #ffb02e 24%,
      #d9480f 42%,
      #3b1206 60%,
      #14060299 80%
    );
  }

  b {
    color: var(--ink);
    font: 600 calc(var(--cell) * 0.7) / 1 var(--font-display);
    text-shadow:
      1px 0 0 #100c0a,
      -1px 0 0 #100c0a,
      0 1px 0 #100c0a,
      0 -1px 0 #100c0a,
      0 2px 0 rgb(16 12 10 / 60%);
  }

  svg {
    width: 82%;
    height: 82%;
  }

  .wax {
    fill: none;
    stroke: var(--wax);
    stroke-linecap: round;
    stroke-width: 3.2;
  }

  .undo {
    stroke: #fffaf0;
    stroke-width: 2.6;
  }

  .eye {
    fill: #f7efe6;
  }

  .iris {
    fill: #7a1410;
  }

  .pupil {
    fill: #ff3b2f;
  }

  .flash {
    fill: #fff;
  }

  /* Something bright is about to show through. */
  i {
    width: 58%;
    height: 58%;
    background: #fff8dc;
    clip-path: polygon(50% 0, 57% 43%, 100% 50%, 57% 57%, 50% 100%, 43% 57%, 0 50%, 43% 43%);
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      background: var(--blank-hover);
    }
  }

  :global(button:active) > .covered {
    background: var(--blank-hover);
    box-shadow: none;
  }
</style>
