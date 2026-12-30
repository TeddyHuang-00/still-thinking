<script lang="ts">
  import type { Cell } from '../../games/mines/cell'
  import { itsHost } from '../hosted/chosen'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  const covered = $derived(cell.kind === 'covered' || flagged)
</script>

<!-- Enamel, and paper below it. What is marked has the sign of the host on it. -->
<span
  class={['cell', { covered, exploded: cell.kind === 'exploded' }]}
  style:--near={cell.kind === 'open' && cell.near > 0 ? `var(--near-${cell.near})` : undefined}
>
  {#if cell.kind === 'open'}
    {#if cell.near > 0}<b>{cell.near}</b>{/if}
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="sign" d={itsHost().sign} />
      {#if cell.kind === 'wrongFlag'}<path class="cross" d="M3 3L21 21M21 3L3 21" />{/if}
    </svg>
  {:else if cell.kind === 'covered'}
    {#if cell.glitter}
      <svg viewBox="0 0 24 24">
        <path class="gem" d="M12 1L21 9L12 23L3 9ZM3 9H21M8.500 9L12 23L15.500 9L12 1Z" />
      </svg>
    {/if}
  {:else}
    <svg viewBox="0 0 24 24">
      <path
        class="spikes"
        d="M12 1.500L13.500 8H10.500ZM12 22.500L10.500 16H13.500ZM1.500 12L8 10.500V13.500ZM22.500 12L16 13.500V10.500ZM4.500 4.500L10 8L8 10ZM19.500 19.500L14 16L16 14ZM19.500 4.500L16 10L14 8ZM4.500 19.500L8 14L10 16Z"
      />
      <circle class="ball" cx="12" cy="12" r="6.500" />
      <path class="gleam" d="M8.400 11.200A3.800 3.800 0 0 1 11.200 8.400" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0.5px;
    display: grid;
    place-items: center;
    background: var(--surface);
    color: var(--text);
  }

  .covered {
    background: var(--sheen), var(--host);
    outline: 1px solid var(--inlay);
    outline-offset: -4px;
  }

  b {
    color: var(--near);
    font: 700 calc(var(--cell) * 0.68) / 1 var(--font-display);
    -webkit-text-stroke: 0.02em;
  }

  svg {
    width: 62%;
    height: 62%;
  }

  .sign {
    fill: var(--on-host);
  }

  .gem {
    fill: var(--gold);
    stroke: #fff;
    stroke-linejoin: round;
    stroke-width: 1.3;
  }

  .cross {
    fill: none;
    stroke: #14102a;
    stroke-linecap: round;
    stroke-width: 3.4;
  }

  .spikes,
  .ball {
    fill: currentColor;
  }

  .gleam {
    fill: none;
    stroke: var(--gold);
    stroke-linecap: round;
    stroke-width: 1.7;
  }

  .exploded {
    background: #b3233a;
    color: #fff;
  }

  .exploded .gleam {
    stroke: #b3233a;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      background: var(--sheen), color-mix(in srgb, #fff 14%, var(--host));
    }
  }

  :global(button:active) > .covered {
    background: color-mix(in srgb, #000 16%, var(--host));
  }
</style>
