<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const flagged = $derived(cell.kind === 'flag' || cell.kind === 'wrongFlag')
  /** Numbers in the colours of code, each in another one. */
  const inks = ['', 'tower', 'mines', '', 'sudoku', 'merge', 'pipes', 'nonogram', 'snake']
</script>

<span class={['cell', cell.kind]}>
  {#if cell.kind === 'open' && cell.near > 0}
    <b style:color="var(--{inks[cell.near] ? `${inks[cell.near]}-accent` : 'danger'})">
      {cell.near}
    </b>
  {:else if cell.kind === 'covered' && cell.glitter}
    <svg class="glitter" viewBox="0 0 24 24">
      <path class="full" d="M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z" />
    </svg>
  {:else if flagged}
    <svg viewBox="0 0 24 24">
      <path class="full" d="M8 4.5l10.5 4L8 12.500z" />
      <path d="M8 4v16.5" />
      {#if cell.kind === 'wrongFlag'}<path class="cross" d="M4 4l16 16M20 4L4 20" />{/if}
    </svg>
  {:else if cell.kind === 'mine' || cell.kind === 'exploded'}
    <!-- A breakpoint, where everything stops. -->
    <svg viewBox="0 0 24 24"><circle class="full" cx="12" cy="12" r="7" /></svg>
  {/if}
</span>

<style>
  .cell {
    position: absolute;
    inset: 0.5px;
    display: grid;
    place-items: center;
    border-radius: 4px;
    background: color-mix(in srgb, var(--text) 3%, var(--surface));
    color: var(--danger);
  }

  :is(.covered, .flag) {
    background: var(--shut);
    box-shadow: inset 0 0 0 1px var(--shut-line);
  }

  .exploded {
    background: color-mix(in srgb, var(--danger) 30%, var(--surface));
    box-shadow: inset 0 0 0 1px var(--danger);
  }

  b {
    font: 600 calc(var(--cell) * 0.5) / 1 var(--mono);
  }

  svg {
    width: 58%;
    height: 58%;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2;
  }

  .full {
    fill: currentColor;
  }

  .glitter {
    color: var(--snake-accent);
  }

  .wrongFlag {
    color: var(--text-soft);
  }

  .cross {
    stroke: var(--danger);
    stroke-width: 3;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered {
      background: color-mix(in srgb, var(--text) 9%, var(--shut));
    }
  }

  :global(button:active) > .covered {
    background: var(--surface);
  }
</style>
