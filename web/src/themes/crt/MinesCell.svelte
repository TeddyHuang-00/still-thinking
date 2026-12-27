<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const signs = { covered: '', flag: 'F', wrongFlag: 'X', mine: '*', exploded: '*' }
  const sign = $derived(
    cell.kind === 'open'
      ? cell.near || ''
      : cell.kind === 'covered' && cell.glitter
        ? '$'
        : signs[cell.kind],
  )
</script>

<span class={['cell', cell.kind]}><b>{sign}</b></span>

<style>
  .cell {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--surface);
    color: var(--mines-accent);
    font: 400 calc(var(--cell) * 0.72) / 1 var(--font-body);
  }

  /* As if every square held one large character that is half as bright. */
  .covered::before {
    position: absolute;
    inset: 1px;
    background: repeating-conic-gradient(var(--text) 0 25%, transparent 0 50%) 0 0 / 4px 4px;
    opacity: 0.62;
    content: '';
  }

  b {
    position: relative;
    font-weight: inherit;
  }

  .covered b:not(:empty) {
    padding-inline: 0.1em;
    background: var(--surface);
  }

  .flag,
  .exploded {
    background: var(--mines-accent);
    color: var(--mines-on-accent);
  }

  .exploded {
    background: var(--danger);
  }

  .wrongFlag {
    color: var(--danger);
  }

  @media (hover: hover) and (pointer: fine) {
    :global(button:hover) > .covered::before {
      opacity: 1;
    }
  }

  :global(button:active) > .covered::before {
    opacity: 0.35;
  }
</style>
