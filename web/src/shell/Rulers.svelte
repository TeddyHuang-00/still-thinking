<script lang="ts">
  import type { Snippet } from 'svelte'
  import { tick } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { isGame, type Play } from '../engine/games'
  import { column } from './cells'

  /** Writes beside a board how its columns and rows are called. */
  let { game, children }: { game: Play; children: Snippet } = $props()

  interface Mark {
    name: string
    at: number
  }

  let around = $state<HTMLElement>()
  let columns = $state.raw<Mark[]>([])
  let rows = $state.raw<Mark[]>([])
  /** Where the board begins, unless it has been scrolled out of sight. */
  let start = $state(0)
  /** For what a theme wants to put in the middle of it. */
  let across = $state(0)

  /** The board, and how wide it is. Some games have nothing to name. */
  const board = $derived.by(() => {
    switch (game) {
      case 'mines':
        return { width: engine.mines!.width, number: engine.mines!.number }
      case 'merge':
        return { width: engine.merge!.board.side, number: engine.merge!.board.number }
      case 'tower':
        return { width: engine.tower!.board.pegs.length, number: engine.tower!.board.number }
      case 'sudoku':
        return { width: engine.sudoku!.side, number: engine.sudoku!.number }
      case 'pipes':
        return { width: engine.pipes!.width, number: engine.pipes!.number }
      case 'nonogram':
        return { width: engine.nonogram!.side, number: engine.nonogram!.number }
      case 'arrows':
        return { width: engine.arrows!.width, number: engine.arrows!.number }
      default:
        return undefined
    }
  })
  const width = $derived(board?.width ?? 0)
  const number = $derived(board?.number)
  const pegs = $derived(game === 'tower')
  // Leave room for both margins before taking the first measurement.
  const hasRows = $derived(board !== undefined && !pegs)

  const grid = () => around?.querySelector('[role="grid"], .grid, .tower, .court, [data-lattice]')

  /** Where columns or rows are, one after the other, given both edges of all cells. */
  const middles = (edges: [from: number, length: number][]) => {
    const all = new Map(edges.map(([from, length]) => [Math.round(from), length]))
    return [...all].sort(([a], [b]) => a - b).map(([from, length]) => from + length / 2)
  }

  /** The first row and the first column of a board that is a single drawing. */
  const squares = ({ left, top, width, height }: DOMRect, columns: number): DOMRect[] => {
    const side = width / columns
    const row = Array.from({ length: columns }, (_, x) => [x, 0] as const)
    const column = Array.from({ length: Math.round(height / side) }, (_, y) => [0, y] as const)
    return [...row, ...column].map(
      ([x, y]) => new DOMRect(left + x * side, top + y * side, side, side),
    )
  }

  function measure() {
    if (!around) return
    const { left, top, right } = around.getBoundingClientRect()
    const place = grid()?.getBoundingClientRect()
    start = Math.max(0, Math.round((place?.left ?? left) - left))
    across = Math.round(Math.min(place?.width ?? 0, right - left))
    if (width === 0) return
    const boxes =
      game === 'arrows'
        ? squares(grid()!.getBoundingClientRect(), width)
        : Array.from(around.querySelectorAll('[data-cell], [data-peg], .hole'), (cell) =>
            cell.getBoundingClientRect(),
          )
    columns = middles(boxes.map((box) => [box.left - left, box.width]))
      .map((at, x) => ({ name: pegs ? String(x + 1) : column(x), at }))
      .filter(({ at }) => at > 0 && at < right - left)
    rows = pegs
      ? []
      : middles(boxes.map((box) => [box.top - top, box.height])).map((at, y) => ({
          name: String(y + 1),
          at,
        }))
  }

  // Guests place their own labels and stamps inside the board.
  const align = $derived(isGame(game) ? measure : undefined)
  $effect(() => {
    if (!align) return
    const watcher = new ResizeObserver(align)
    watcher.observe(around!)
    const inner = grid()
    if (inner) watcher.observe(inner)
    return () => watcher.disconnect()
  })

  // Another board may have as much room, but other squares.
  $effect(() => {
    if (width || number) tick().then(measure)
  })
</script>

<div
  class={['rulers', { rows: hasRows }]}
  style:--board-start="{start}px"
  style:--board-width={across > 0 ? `${across}px` : undefined}
  bind:this={around}
  onscrollcapture={align}
>
  {#if board}
    <div aria-hidden="true">
      {#each columns as { name, at } (name)}<i class="column" style:left="{at}px">{name}</i>{/each}
      {#each rows as { name, at } (name)}<i class="row" style:top="{at}px" style:left="{start}px">
          {name}
        </i>{/each}
    </div>
  {/if}
  {@render children()}
</div>

<style>
  .rulers {
    position: relative;
    padding-top: 1.25rem;
  }

  /* As much on both sides, so that the board stays in the middle. */
  .rows {
    padding-inline: 1.4rem;
  }

  i {
    position: absolute;
    color: var(--text-soft);
    font: 500 0.75rem/1 var(--font-body);
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }

  .column {
    top: 0.25rem;
    translate: -50% 0;
  }

  .row {
    width: 1.1rem;
    margin-left: -1.4rem;
    text-align: right;
    translate: 0 -50%;
  }
</style>
