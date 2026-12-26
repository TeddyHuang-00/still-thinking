<script lang="ts">
  import type { MinesView } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'
  import { readCell, type Cell } from './cell'
  import { isTurned } from './turn'

  export type Tool = 'dig' | 'flag' | 'blast'

  interface Props {
    view: MinesView
    /** What a tap or click does. */
    tool: Tool
    onmove: (tool: Tool, cell: number) => void
  }

  let { view, tool, onmove }: Props = $props()

  const HOLD_MS = 350
  const RIPPLE_MS_PER_CELL = 16
  const RIPPLE_LIMIT_MS = 240

  const cells = $derived(
    Array.from(view.cells, (character, index): Cell =>
      view.veins.includes(index) && character === '.'
        ? { kind: 'covered', glitter: true }
        : readCell(character),
    ),
  )
  /** What the page has around the board from top to bottom, in pixels. */
  const AROUND = 320
  let width = $state(0)
  let screen = $state(0)
  const turned = $derived(isTurned(view.width, view.height, { width, height: screen - AROUND }))
  const columns = $derived(turned ? view.height : view.width)
  const height = $derived(turned ? view.width : view.height)
  const at = (row: number, column: number) =>
    turned ? column * view.width + row : row * view.width + column
  /** The row and column where a square is shown. */
  function place(index: number): [row: number, column: number] {
    const [y, x] = [Math.floor(index / view.width), index % view.width]
    return turned ? [x, y] : [y, x]
  }
  const rows = $derived(
    Array.from({ length: height }, (_, row) =>
      Array.from({ length: columns }, (_, column) => at(row, column)),
    ),
  )
  const Skin = $derived(appearance.theme!.skins.minesCell)

  let grid: HTMLElement
  let cursor = $state(0)
  /** Where the ripple of opening squares starts. Not used for keyboard moves. */
  let origin = $state<number>()
  /** The one square that Tab reaches. Arrow keys move from there. */
  const current = $derived(Math.min(cursor, cells.length - 1))

  function describe(index: number, cell: Cell): string {
    const { contents, square } = text.mines
    const words =
      cell.kind === 'open'
        ? contents.open(cell.near)
        : cell.kind === 'covered' && cell.glitter
          ? contents.glitter
          : contents[cell.kind]
    const [row, column] = place(index)
    return square(row + 1, column + 1, words)
  }

  function rippleDelay(index: number): string {
    if (origin === undefined) return '0ms'
    const dx = (index % view.width) - (origin % view.width)
    const dy = Math.floor(index / view.width) - Math.floor(origin / view.width)
    return `${Math.min(Math.hypot(dx, dy) * RIPPLE_MS_PER_CELL, RIPPLE_LIMIT_MS)}ms`
  }

  function cellAt(event: Event): number | undefined {
    const button = (event.target as Element).closest<HTMLElement>('[data-cell]')
    return button ? Number(button.dataset.cell) : undefined
  }

  function onclick(event: MouseEvent) {
    const cell = cellAt(event)
    // Clicks made with the keyboard have no click count.
    const keyboard = event.detail === 0
    if (cell === undefined || (hold.done && !keyboard)) return
    cursor = cell
    origin = keyboard ? undefined : cell
    onmove(tool, cell)
  }

  // Holding a finger down does whatever a tap doesn't. If the finger moves, the
  // browser starts scrolling and cancels the pointer.
  const hold = { timer: 0, touch: false, done: false }

  function onpointerdown(event: PointerEvent) {
    const cell = cellAt(event)
    hold.touch = event.pointerType !== 'mouse'
    hold.done = false
    clearTimeout(hold.timer)
    if (cell === undefined || !hold.touch || !event.isPrimary) return
    hold.timer = window.setTimeout(() => {
      hold.done = true
      cursor = cell
      origin = cell
      navigator.vibrate?.(12)
      onmove(tool === 'dig' ? 'flag' : 'dig', cell)
    }, HOLD_MS)
  }

  function release() {
    clearTimeout(hold.timer)
  }

  function oncontextmenu(event: MouseEvent) {
    event.preventDefault()
    const cell = cellAt(event)
    // On touch screens this event comes from holding, which is handled above.
    if (cell === undefined || hold.touch) return
    cursor = cell
    onmove('flag', cell)
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const [row, column] = place(current)
    const targets: Record<string, number | false> = {
      ArrowLeft: column > 0 && at(row, column - 1),
      ArrowRight: column < columns - 1 && at(row, column + 1),
      ArrowUp: row > 0 && at(row - 1, column),
      ArrowDown: row < height - 1 && at(row + 1, column),
      Home: at(row, 0),
      End: at(row, columns - 1),
    }
    const target = targets[event.key]
    if (target !== undefined) {
      event.preventDefault()
      if (target === false) return
      cursor = target
      grid.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus()
    } else if (event.key.toLowerCase() === 'f') {
      onmove('flag', current)
    }
  }
</script>

<svelte:window bind:innerHeight={screen} />

<div class="fit" bind:clientWidth={width} style:--columns={columns} style:--rows={height}>
  <div
    bind:this={grid}
    class={['grid', { blasting: tool === 'blast' }]}
    role="grid"
    tabindex="-1"
    aria-label={text.mines.board(columns, height)}
    {onclick}
    {onpointerdown}
    onpointerup={release}
    onpointercancel={release}
    {oncontextmenu}
    {onkeydown}
  >
    {#each rows as row, at (at)}
      <div class="row" role="row">
        {#each row as index (index)}
          <button
            type="button"
            role="gridcell"
            data-cell={index}
            tabindex={index === current ? 0 : -1}
            aria-label={describe(index, cells[index]!)}
            style:--reveal-delay={rippleDelay(index)}
          >
            <Skin cell={cells[index]!} />
          </button>
        {/each}
      </div>
    {/each}
  </div>
</div>

<style>
  .fit {
    container-type: inline-size;
    width: 100%;
  }

  .grid {
    --room: calc(100cqi - 2 * var(--frame-width) - (var(--columns) - 1) * var(--line-width));
    --across: calc(var(--room) / var(--columns));
    --down: calc((100dvh - var(--around-board, 12rem)) / var(--rows));
    /* Fits the screen if that leaves squares big enough to hit, and otherwise
       scrolls. Whole pixels keep the lines sharp. */
    --cell: max(
      18px,
      round(down, min(var(--across), max(var(--down), var(--comfortable)), 46px), 1px)
    );
    --comfortable: 30px;

    display: grid;
    gap: var(--line-width);
    width: max-content;
    margin-inline: auto;
    border: var(--frame-width) solid var(--text);
    background: var(--line);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  @media (pointer: fine) {
    .grid {
      --comfortable: 24px;
    }
  }

  /* On the narrowest phones, the largest boards are wider than the page. The
     padding leaves room for the outline of the outermost squares. */
  @media (max-width: 30rem) {
    .fit {
      width: auto;
      margin: -5px;
      padding: 5px;
      overflow: auto hidden;
    }
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--cell));
    gap: var(--line-width);
  }

  button {
    position: relative;
    width: var(--cell);
    height: var(--cell);
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  /* Shows the 3 by 3 squares that dynamite would clear. */
  @media (hover: hover) and (pointer: fine) {
    .blasting button:hover::after {
      position: absolute;
      z-index: 2;
      inset: calc(-1 * var(--cell) - var(--line-width));
      border: 3px dashed var(--text);
      pointer-events: none;
      content: '';
    }

    .blasting button:hover {
      z-index: 2;
    }
  }

  button:focus-visible {
    z-index: 1;
    outline: 3px solid var(--text);
    outline-offset: 0;
    box-shadow: 0 0 0 5px var(--background);
  }
</style>
