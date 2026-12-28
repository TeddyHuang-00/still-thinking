<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'
  import { readFace } from './squares'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const Square = $derived(appearance.theme!.skins.nonogramSquare)
  /** Clues of rows and columns, squares, and the line that the picture is about. */
  const lessons = [
    {
      rows: ['1 2', '4', '2', '1'],
      columns: ['2', '1', '3', '4'],
      cells: '#.##............',
      row: 0,
    },
    {
      rows: ['1 2', '4', '2', '1'],
      columns: ['2', '1', '3', '4'],
      cells: '#x##............',
      row: 0,
    },
    {
      rows: ['1 2', '4', '2', '1'],
      columns: ['2', '1', '3', '4'],
      cells: '#x######x!......',
      row: 2,
    },
  ]
  const lesson = $derived(lessons[card]!)
</script>

<div class="nonogram-lesson">
  <span></span>
  {#each lesson.columns as clue, at (at)}<b>{clue}</b>{/each}
  {#each lesson.rows as clue, row (row)}
    <b class={['side', { lit: row === lesson.row }]}>{clue}</b>
    {#each { length: 4 }, column (column)}
      <span class={['square', { lit: row === lesson.row }]}>
        <Square face={readFace(lesson.cells[4 * row + column]!)} done={false} />
      </span>
    {/each}
  {/each}
</div>

<style>
  div {
    --cell: 1.1rem;

    display: grid;
    grid-template: var(--cell) repeat(4, var(--cell)) / 1.5rem repeat(4, var(--cell));
    gap: var(--line-width);
  }

  b {
    display: grid;
    place-items: center;
    font-size: 0.75rem;
    line-height: 1;
  }

  .side {
    justify-items: end;
    padding-right: 0.25rem;
    white-space: nowrap;
    word-spacing: 0.15em;
  }

  .square {
    position: relative;
    display: grid;
    background: var(--surface);
    outline: var(--line-width) solid var(--line);
  }

  .square.lit {
    background: color-mix(in srgb, var(--accent) 22%, var(--surface));
  }

  b.lit {
    color: var(--accent);
    font-weight: 900;
  }

  @media (min-width: 40rem) {
    div {
      --cell: 1.35rem;
    }
  }
</style>
