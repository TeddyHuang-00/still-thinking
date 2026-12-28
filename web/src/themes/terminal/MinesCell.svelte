<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
</script>

<span class={['cell', cell.kind]}>
  {#if cell.kind === 'open' && cell.near > 0}
    <!-- Higher numbers stand out more. -->
    <b style:--near={cell.near}>{cell.near}</b>
  {:else if cell.kind === 'covered' && cell.glitter}
    <svg viewBox="0 0 24 24"><path class="full" d="M12 3l9 9-9 9-9-9z" /></svg>
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="full" d="M8 4l11 4.5L8 13z" />
      <path d="M8 3.5v17" />
      {#if cell.kind === 'wrongFlag'}<path class="cross" d="M4 4l16 16M20 4L4 20" />{/if}
    </svg>
  {:else if cell.kind === 'mine' || cell.kind === 'exploded'}
    <svg viewBox="0 0 24 24"><circle class="full" cx="12" cy="12" r="6" /></svg>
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

  .covered {
    background: linear-gradient(
      165deg,
      color-mix(in srgb, var(--mines-accent) 36%, var(--surface)),
      color-mix(in srgb, var(--mines-accent) 21%, var(--surface))
    );
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.18);
    color: var(--mines-accent);
  }

  .flag {
    background: linear-gradient(
      165deg,
      color-mix(in srgb, var(--mines-accent) 82%, #fff),
      var(--mines-accent) 55%
    );
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.45);
    color: var(--mines-on-accent);
  }

  .wrongFlag {
    color: var(--mines-accent);
  }

  .exploded {
    background: var(--danger);
    color: var(--background);
  }

  b {
    color: color-mix(in srgb, var(--mines-accent) calc(100% - 22% * var(--near)), var(--text));
    font: 700 calc(var(--cell) * 0.52) / 1 var(--font-body);
  }

  svg {
    width: 62%;
    height: 62%;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2.4;
  }

  .full {
    fill: currentColor;
  }

  .cross {
    stroke: var(--danger);
    stroke-width: 3;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      background: color-mix(in srgb, var(--mines-accent) 42%, var(--surface));
    }
  }

  :global(button:active) > .covered {
    background: color-mix(in srgb, var(--mines-accent) 14%, var(--surface));
  }
</style>
