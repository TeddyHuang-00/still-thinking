<script lang="ts">
  import type { Cell } from '../../games/mines/cell'
  import { itsHost } from '../hosted/chosen'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  const covered = $derived(cell.kind === 'covered' || flagged)
</script>

<!-- What is marked has the sign of the host on it. -->
<span
  class={['cell', { covered, flagged, exploded: cell.kind === 'exploded' }]}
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
        <path class="gem" d="M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1Z" />
      </svg>
    {/if}
  {:else}
    <svg viewBox="0 0 24 24">
      <path class="spikes" d="M12 2V22M2 12H22M5 5L19 19M19 5L5 19" />
      <circle class="ball" cx="12" cy="12" r="6.8" />
      <circle class="gleam" cx="9.6" cy="9.6" r="1.7" />
    </svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0.5px;
    display: grid;
    place-items: center;
    border-radius: 22%;
    background: var(--surface);
    color: var(--text);
  }

  .covered {
    background: var(--key);
  }

  .flagged {
    background: var(--host);
  }

  b {
    color: var(--near);
    font: 800 calc(var(--cell) * 0.56) / 1 var(--font-body);
  }

  svg {
    width: 62%;
    height: 62%;
  }

  .sign {
    fill: #fff;
  }

  .gem {
    fill: #fff;
    stroke: var(--stroke);
    stroke-linejoin: round;
    stroke-width: 1.5;
  }

  .cross {
    fill: none;
    stroke: var(--stroke);
    stroke-linecap: round;
    stroke-width: 4;
  }

  .spikes {
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 3;
  }

  .ball {
    fill: currentColor;
  }

  .gleam {
    fill: var(--surface);
  }

  .exploded {
    background: #ce2846;
    color: #fff;
  }

  .exploded .gleam {
    fill: #ce2846;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      filter: brightness(1.08);
    }
  }

  :global(button:active) > .covered {
    background: color-mix(in srgb, var(--host) 80%, var(--stroke));
  }
</style>
