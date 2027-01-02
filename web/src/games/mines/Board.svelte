<script lang="ts">
  import { untrack } from 'svelte'
  import type { MinesView } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'
  import { shortcut } from '../../ui/keys'
  import { fitTo } from '../../ui/resize'
  import { Hold } from '../hold.svelte'
  import { GLITTER, readCell, type Cell } from './cell'
  import { sight } from './sight.svelte'
  import { isTurned } from './turn'
  import { EDGE, spread, type Look, type Wave } from './wave'

  export type Tool = 'dig' | 'flag' | 'blast'

  interface Props {
    view: MinesView
    /** What a tap or click does. */
    tool: Tool
    /** Whether opposite edges touch. Then each edge shows what lies beyond it. */
    wraps: boolean
    onmove: (tool: Tool, cell: number) => void
  }

  let { view, tool, wraps, onmove }: Props = $props()

  const MOST_WAVES = 6

  const faces = $derived.by(() => {
    const faces = Array.from(view.cells)
    for (const vein of view.veins) if (faces[vein] === '.') faces[vein] = GLITTER
    return faces.join('')
  })
  const cells = $derived(Array.from(faces, readCell))

  /** The last square that the player used, where a wave may start. */
  let touched: number | undefined
  /** Changes that are still spreading, oldest first. */
  let waves = $state.raw<(Wave & { id: number })[]>([])
  let last: (Look & { id: number }) | undefined
  // Before the page is updated, or squares would show their new face too early.
  $effect.pre(() => {
    const look = { number: view.number, width: view.width, faces }
    untrack(() => {
      const id = (last?.id ?? 0) + 1
      // Nobody is watching a hidden page, and waves only end where they are seen.
      const wave = last && !document.hidden ? spread(last, look, touched) : undefined
      if (last?.number !== look.number) waves = []
      if (wave) waves = [...waves.slice(1 - MOST_WAVES), { ...wave, id }]
      last = { ...look, id }
    })
  })

  /** What the page has around the board from top to bottom, in pixels. */
  const AROUND = 320
  let width = $state(0)
  let screen = $state(0)
  // Turning a rectangular board changes the height of the box being measured.
  const measure = (box: HTMLElement) => fitTo(box, () => (width = box.clientWidth))
  const turned = $derived(isTurned(view.width, view.height, { width, height: screen - AROUND }))
  $effect.pre(() => {
    sight.turned = turned
  })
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
  /** The squares beyond the edges, by where they are shown. */
  const beyond = $derived.by(() => {
    if (!wraps) return []
    const round = (at: number, length: number) => (at + length) % length
    const place = (row: number, column: number) => ({
      row,
      column,
      index: at(round(row, height), round(column, columns)),
    })
    const along = Array.from({ length: columns + 2 }, (_, column) => column - 1)
    const down = Array.from({ length: height }, (_, row) => row)
    return [
      ...along.flatMap((column) => [place(-1, column), place(height, column)]),
      ...down.flatMap((row) => [place(row, -1), place(row, columns)]),
    ]
  })
  const Skin = $derived(appearance.theme!.skins.minesCell)

  let grid: HTMLElement
  let cursor = $state(0)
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

  function move(tool: Tool, cell: number) {
    cursor = cell
    touched = cell
    onmove(tool, cell)
  }

  function cellAt(event: Event): number | undefined {
    const button = (event.target as Element).closest<HTMLElement>('[data-cell], [data-beyond]')
    return button ? Number(button.dataset.cell ?? button.dataset.beyond) : undefined
  }

  function onclick(event: MouseEvent) {
    const cell = cellAt(event)
    // Clicks made with the keyboard have no click count.
    const keyboard = event.detail === 0
    if (cell === undefined || (hold.done && !keyboard)) return
    move(tool, cell)
  }

  // Holding a finger down does whatever a tap doesn't. If the finger moves, the
  // browser starts scrolling and cancels the pointer.
  const hold = new Hold(() => view.number)
  let touch = false

  function onpointerdown(event: PointerEvent) {
    if (!event.isPrimary) return
    const cell = cellAt(event)
    touch = event.pointerType !== 'mouse'
    hold.reset()
    if (cell === undefined || !touch) return
    hold.begin(event, () => move(tool === 'dig' ? 'flag' : 'dig', cell))
  }

  function oncontextmenu(event: MouseEvent) {
    event.preventDefault()
    const cell = cellAt(event)
    // On touch screens this event comes from holding, which is handled above.
    if (cell === undefined || touch) return
    move('flag', cell)
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (!key) return
    const [row, column] = place(current)
    const targets: Record<string, number | false> = {
      ArrowLeft: (wraps || column > 0) && at(row, (column + columns - 1) % columns),
      ArrowRight: (wraps || column < columns - 1) && at(row, (column + 1) % columns),
      ArrowUp: (wraps || row > 0) && at((row + height - 1) % height, column),
      ArrowDown: (wraps || row < height - 1) && at((row + 1) % height, column),
      Home: at(row, 0),
      End: at(row, columns - 1),
    }
    const target = targets[event.key]
    if (target !== undefined) {
      event.preventDefault()
      if (target === false) return
      cursor = target
      grid.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus()
    } else if (key === 'f') {
      move('flag', current)
    }
  }
</script>

<svelte:window bind:innerHeight={screen} />

<div
  class="fit"
  {@attach measure}
  style:--columns={columns}
  style:--rows={height}
  style:--rim={wraps ? 1 : 0}
>
  <div
    bind:this={grid}
    class={['grid', { wraps, blasting: tool === 'blast' }]}
    role="grid"
    tabindex="-1"
    aria-label={text.mines.board(columns, height)}
    {onclick}
    {onpointerdown}
    onpointerup={hold.end}
    onpointercancel={hold.end}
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
          >
            <Skin cell={cells[index]!} spot={index} />
          </button>
        {/each}
      </div>
    {/each}
    {#if wraps}
      <div class="beyond" aria-hidden="true">
        {#each beyond as { row, column, index } (`${row} ${column}`)}
          <span data-beyond={index} style:grid-area="{row + 2} / {column + 2}">
            <span><Skin cell={cells[index]!} spot={index} /></span>
          </span>
        {/each}
      </div>
    {/if}
    <!-- Each wave is a sheet with the old squares, in which a hole grows. One such
         sheet costs far less than changing hundreds of squares one by one. -->
    {#each waves as { id, covers, start, reach, duration } (id)}
      {const [row, column] = $derived(place(start))}
      <div
        class="wave"
        aria-hidden="true"
        style:--row={row}
        style:--column={column}
        style:--reach={reach}
        style:--width={EDGE}
        style:animation-duration="{duration}ms"
        onanimationend={() => (waves = waves.filter((wave) => wave.id !== id))}
      >
        {#each covers as { square, face } (square)}
          {const [row, column] = $derived(place(square))}
          <span style:grid-area="{row + 1} / {column + 1}">
            <Skin cell={readCell(face)} spot={square} />
          </span>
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
    --step: calc(var(--cell) + var(--line-width));
    --wide: calc(var(--columns) + 2 * var(--rim));
    --tall: calc(var(--rows) + 2 * var(--rim));
    --room: calc(100cqi - 2 * var(--frame-width) - (var(--wide) - 1) * var(--line-width));
    --across: calc(var(--room) / var(--wide));
    --down: calc((100dvh - var(--around-board, 12rem)) / var(--tall));
    /* Fits the screen if that leaves squares big enough to hit, and otherwise
       scrolls. Whole pixels keep the lines sharp. */
    --cell: max(
      14px,
      round(down, min(var(--across), max(var(--down), var(--comfortable)), 46px), 1px)
    );
    --comfortable: 30px;

    position: relative;
    display: grid;
    gap: var(--line-width);
    width: max-content;
    margin-inline: auto;
    padding: calc(var(--rim) * var(--step));
    border: var(--frame-width) solid var(--outline);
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

  @property --spread {
    syntax: '<length>';
    inherits: false;
    initial-value: 0px;
  }

  /* The board has no edge, so its frame only shows where it starts again. */
  .wraps {
    border-color: transparent;
    background: none;
  }

  .wraps .row {
    background: var(--line);
    box-shadow: 0 0 0 var(--line-width) var(--line);
  }

  .beyond {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: repeat(var(--tall), var(--cell)) / repeat(var(--wide), var(--cell));
    gap: var(--line-width);
    pointer-events: none;
  }

  .beyond::after {
    position: absolute;
    inset: calc(var(--step) - var(--line-width));
    outline: var(--frame-width) dashed var(--text);
    content: '';
  }

  [data-beyond] {
    display: grid;
    cursor: pointer;
    pointer-events: auto;
  }

  [data-beyond] > span {
    position: relative;
    opacity: 0.4;
  }

  .wave {
    position: absolute;
    inset: calc(var(--rim) * var(--step));
    display: grid;
    grid-template: repeat(var(--rows), var(--cell)) / repeat(var(--columns), var(--cell));
    gap: var(--line-width);
    pointer-events: none;
    mask-image: radial-gradient(
      circle at calc((var(--column) + 0.5) * var(--step)) calc((var(--row) + 0.5) * var(--step)),
      transparent calc(var(--spread) - var(--width) * var(--step)),
      black var(--spread)
    );
    /* A ripple travels at a constant speed. */
    animation: spread linear both;
  }

  .wave span {
    position: relative;
  }

  @keyframes spread {
    to {
      --spread: calc(var(--reach) * var(--step));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .wave {
      mask-image: none;
      animation-name: fade;
    }

    @keyframes fade {
      to {
        opacity: 0;
      }
    }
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
