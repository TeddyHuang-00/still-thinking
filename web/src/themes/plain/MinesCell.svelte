<script lang="ts">
  import type { Cell } from '../../games/mines/cell'

  let { cell }: { cell: Cell } = $props()

  const marks = { covered: '', flag: '⚑', mine: '●', exploded: '✹', wrongFlag: '✗' }
  const mark = $derived(
    cell.kind === 'open'
      ? cell.near || ''
      : cell.kind === 'covered' && cell.glitter
        ? '◆'
        : marks[cell.kind],
  )
</script>

<span data-kind={cell.kind}>{mark}</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--surface);
    font-size: calc(var(--cell) * 0.5);
  }

  [data-kind='covered'],
  [data-kind='flag'] {
    background: var(--line);
  }
</style>
