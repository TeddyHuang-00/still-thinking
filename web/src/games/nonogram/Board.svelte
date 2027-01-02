<script lang="ts">
  import { untrack } from 'svelte'
  import type { TransitionConfig } from 'svelte/transition'
  import { quintOut } from 'svelte/easing'
  import { prefersReducedMotion } from 'svelte/motion'
  import type { NonogramView } from '../../engine/protocol'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import { shortcut } from '../../ui/keys'
  import { Hold } from '../hold.svelte'
  import { above, beside, readFace, type Clue, type Face } from './squares'

  export type Tool = 'fill' | 'cross' | 'roller'

  interface Props {
    view: NonogramView
    /** What a tap or click does. */
    tool: Tool
    onmove: (tool: Tool, cell: number) => void
    onroll: (line: number) => void
  }

  let { view, tool, onmove, onroll }: Props = $props()

  /** Milliseconds for a wave to get one square further. */
  const WAVE = 24

  const words = $derived(later.nonogram)
  const Square = $derived(appearance.theme!.skins.nonogramSquare)
  const side = $derived(view.side)
  const cells = $derived(Array.from(view.cells, readFace))
  const rowClues = $derived(view.clues.slice(0, side))
  const columnClues = $derived(view.clues.slice(side))
  const over = $derived(view.status !== 'playing')
  const row = (cell: number) => Math.floor(cell / side)
  const column = (cell: number) => cell % side
  const rows = $derived(
    Array.from({ length: side }, (_, row) =>
      Array.from({ length: side }, (_, column) => row * side + column),
    ),
  )

  let grid: HTMLElement
  let cursor = $state(0)
  /** The one square that Tab reaches. Arrow keys move from there. */
  const current = $derived(Math.min(cursor, cells.length - 1))
  /** The square under the pointer, whose clues light up. */
  let pointed = $state<number>()
  let focused = $state(false)
  const near = $derived(pointed ?? (focused ? current : undefined))

  /** Where the last change began, so that others follow in a wave. */
  let origin = 0
  let last: { number: number; cells: string } | undefined
  // Before the page is updated, so that new ink knows when to appear.
  $effect.pre(() => {
    const { number, cells } = view
    untrack(() => {
      if (last?.number !== number) origin = 0
      else {
        const changed = Array.from(cells).findIndex((face, cell) => face !== last!.cells[cell])
        const touched = cells[origin] !== last.cells[origin]
        if (changed >= 0 && !touched) origin = changed
      }
      last = { number, cells }
    })
  })

  const appear = (_: Element, cell: number): TransitionConfig => ({
    duration: 200,
    delay: WAVE * Math.hypot(row(cell) - row(origin), column(cell) - column(origin)),
    easing: quintOut,
    css: (t) =>
      prefersReducedMotion.current ? `opacity: ${t}` : `opacity: ${t}; scale: ${0.7 + 0.3 * t}`,
  })

  const describe = (cell: number, face: Face) =>
    words.cell(row(cell) + 1, column(cell) + 1, words.contents[face])

  function move(tool: Tool, cell: number) {
    cursor = cell
    if (tool === 'roller') {
      onroll(row(cell))
      return
    }
    origin = cell
    onmove(tool, cell)
  }

  const opposite = $derived(tool === 'cross' ? 'fill' : 'cross')

  function cellAt(event: Event): number | undefined {
    const button = (event.target as Element).closest<HTMLElement>('[data-cell]')
    return button ? Number(button.dataset.cell) : undefined
  }

  /** A stroke with the mouse. It keeps to one row or column and ends with a slip. */
  let stroke:
    { tool: Tool; from: number; mistakes: number; done: Set<number>; face: Face } | undefined
  const mistakes = () => view.slips - view.erasers

  function drag(cell: number) {
    if (!stroke || stroke.done.has(cell) || mistakes() !== stroke.mistakes) return
    const straight = row(cell) === row(stroke.from) || column(cell) === column(stroke.from)
    // Crosses are either drawn or rubbed out, never both in one stroke.
    if (!straight || cells[cell] !== stroke.face) return
    stroke.done.add(cell)
    move(stroke.tool, cell)
  }

  // Holding a finger down does whatever a tap doesn't.
  const hold = new Hold(
    () => view.number,
    () => (stroke = undefined),
  )
  let mouse = false

  function onpointerdown(event: PointerEvent) {
    if (!event.isPrimary) return
    const cell = cellAt(event)
    mouse = event.pointerType === 'mouse'
    hold.reset()
    if (cell === undefined) return
    if (mouse) {
      if (event.button !== 0 && event.button !== 2) return
      const used = event.button === 2 && tool !== 'roller' ? opposite : tool
      const face = cells[cell]!
      stroke = { tool: used, from: cell, mistakes: mistakes(), done: new Set([cell]), face }
      move(used, cell)
      if (used === 'roller') stroke = undefined
    } else {
      hold.begin(event, () => move(tool === 'roller' ? tool : opposite, cell))
    }
  }

  function onpointerover(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    pointed = cellAt(event)
    if (!event.buttons) stroke = undefined
    else if (pointed !== undefined) drag(pointed)
  }

  function onclick(event: MouseEvent) {
    const cell = cellAt(event)
    // Clicks made with the keyboard have no click count. The mouse has done its
    // work already when the button went down.
    const keyboard = event.detail === 0
    if (cell === undefined || (!keyboard && (mouse || hold.done))) return
    move(tool, cell)
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (!key) return
    const cell = cellAt(event)
    if (cell === undefined) return
    const [y, x] = [row(cell), column(cell)]
    const targets: Record<string, number> = {
      ArrowLeft: cell - (x > 0 ? 1 : 0),
      ArrowRight: cell + (x < side - 1 ? 1 : 0),
      ArrowUp: cell - (y > 0 ? side : 0),
      ArrowDown: cell + (y < side - 1 ? side : 0),
      Home: y * side,
      End: y * side + side - 1,
    }
    const target = targets[event.key]
    if (target !== undefined) {
      event.preventDefault()
      cursor = target
      grid.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus()
    } else if (key === 'x') {
      move('cross', cell)
    }
  }
</script>

<svelte:window
  onpointerup={() => (stroke = undefined)}
  onpointercancel={() => (stroke = undefined)}
/>

{#snippet clue(line: number, blocks: Clue, name: string, lit: boolean)}
  {const label = $derived(words.clue(name, (line % side) + 1, blocks))}
  <div
    role={line < side ? 'rowheader' : 'columnheader'}
    aria-label={label}
    class={['clue', line < side ? 'left' : 'top', { lit, finished: view.finished[line] }]}
  >
    {#if blocks === null}<b class="untold">?</b>{:else}
      {#each blocks as block, at (at)}<b>{block}</b>{:else}<b>0</b>{/each}
    {/if}
    {#if tool === 'roller' && !over && !view.finished[line]}
      <button type="button" class="roll" aria-label={words.roll(label)} onclick={() => onroll(line)}
      ></button>
    {/if}
  </div>
{/snippet}

<div
  class="fit"
  style:--side={side}
  style:--beside={beside(rowClues)}
  style:--above={above(columnClues)}
>
  <div
    bind:this={grid}
    class={['grid', { over }]}
    role="grid"
    tabindex="-1"
    aria-label={words.board(side)}
    {onclick}
    {onpointerdown}
    onpointerup={hold.end}
    onpointercancel={hold.end}
    {onpointerover}
    onpointerleave={() => (pointed = undefined)}
    oncontextmenu={(event) => event.preventDefault()}
    onfocusin={(event) => (focused = (event.target as Element).matches(':focus-visible'))}
    onfocusout={() => (focused = false)}
    {onkeydown}
  >
    <div class="row head" role="row">
      <div role="cell" class="corner"></div>
      {#each columnClues as blocks, at (at)}
        {@render clue(side + at, blocks, words.column, near !== undefined && column(near) === at)}
      {/each}
    </div>
    {#each rows as squares, at (at)}
      <div class="row" role="row">
        {@render clue(at, rowClues[at]!, words.row, near !== undefined && row(near) === at)}
        {#each squares as cell (cell)}
          {const face = $derived(cells[cell]!)}
          <button
            type="button"
            role="gridcell"
            data-cell={cell}
            tabindex={cell === current ? 0 : -1}
            aria-label={describe(cell, face)}
          >
            {#key `${view.number} ${face}`}
              <span class="mark" in:appear={cell}>
                <Square {face} done={view.status === 'won'} />
              </span>
            {/key}
            {#if face === 'slip'}<span class="alarm"></span>{/if}
          </button>
        {/each}
      </div>
    {/each}
    <!-- A thicker line after every five squares. -->
    <div class="rules" aria-hidden="true">
      {#each { length: Math.ceil(side / 5) - 1 }, at (at)}
        <span class="down" style:--at={(at + 1) * 5}></span>
        <span class="across" style:--at={(at + 1) * 5}></span>
      {/each}
    </div>
  </div>
</div>

<style>
  .fit {
    container-type: inline-size;
    width: 100%;
  }

  .grid {
    --cell: max(
      12px,
      round(
        down,
        min(
          (100cqi - var(--frame-width) - 1px) / (var(--side) + var(--beside)),
          max((100dvh - var(--around-board, 12rem)) / (var(--side) + var(--above)), 26px),
          3.6rem
        ),
        1px
      )
    );
    --left: round(up, var(--beside) * var(--cell), 1px);
    --top: round(up, var(--above) * var(--cell), 1px);

    position: relative;
    display: grid;
    grid-template-rows: var(--top) repeat(var(--side), var(--cell));
    width: max-content;
    margin-inline: auto;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  .row {
    display: grid;
    grid-template-columns: var(--left) repeat(var(--side), var(--cell));
  }

  .row:not(.head) {
    background: linear-gradient(var(--surface) 0 0) right / calc(100% - var(--left)) 100% no-repeat;
  }

  .clue {
    position: relative;
    display: flex;
    justify-content: flex-end;
    color: var(--text);
    font-size: max(calc(var(--cell) * 0.5), 9px);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    transition: color 160ms ease;
  }

  .left {
    gap: calc(var(--cell) * 0.24);
    align-items: center;
    padding-right: calc(var(--cell) * 0.24);
  }

  .top {
    flex-direction: column;
    align-items: center;
    padding-bottom: calc(var(--cell) * 0.18);
  }

  .top b {
    height: calc(var(--cell) * 0.6);
  }

  .clue b {
    font-weight: 700;
  }

  .finished {
    color: var(--text-soft);
  }

  .finished b {
    font-weight: 400;
    text-decoration: line-through;
  }

  .clue .untold {
    color: var(--accent);
  }

  .lit {
    background: color-mix(in srgb, var(--accent) 16%, transparent);
  }

  .roll {
    position: absolute;
    inset: 1px;
    padding: 0;
    border: 2px dashed var(--accent);
    border-radius: var(--radius);
    background: none;
    cursor: pointer;
  }

  [data-cell] {
    position: relative;
    display: grid;
    width: var(--cell);
    height: var(--cell);
    padding: 0;
    border: 0;
    background: none;
    box-shadow: inset calc(-1 * var(--line-width)) calc(-1 * var(--line-width)) 0 var(--line);
    cursor: pointer;
  }

  .over [data-cell] {
    cursor: default;
  }

  .mark {
    position: absolute;
    inset: 0 var(--line-width) var(--line-width) 0;
    display: grid;
    place-items: center;
  }

  .rules {
    position: absolute;
    inset: var(--top) 0 0 var(--left);
    outline: var(--frame-width) solid var(--outline);
    pointer-events: none;
  }

  .rules span {
    position: absolute;
    background: var(--text);
  }

  /* Between two painted squares, too, the lines have to stand out. */
  .rules {
    isolation: isolate;
  }

  .rules span::before {
    position: absolute;
    z-index: -1;
    inset: -1px;
    background: var(--surface);
    content: '';
  }

  .down {
    inset-block: 0;
    left: calc(var(--at) * var(--cell) - var(--line-width) - 0.5px);
    width: calc(var(--line-width) + 1px);
  }

  .across {
    inset-inline: 0;
    top: calc(var(--at) * var(--cell) - var(--line-width) - 0.5px);
    height: calc(var(--line-width) + 1px);
  }

  /* A slip. */
  .alarm {
    position: absolute;
    inset: 0;
    background: var(--danger);
    opacity: 0;
    pointer-events: none;
    animation: alarm 420ms ease-out;
  }

  @keyframes alarm {
    20% {
      opacity: 0.45;
    }
  }

  button:focus-visible {
    z-index: 1;
    outline: 3px solid var(--text);
    outline-offset: 0;
    box-shadow: 0 0 0 5px var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    .grid:not(.over) [data-cell]:hover {
      background: color-mix(in srgb, var(--accent) 18%, var(--surface));
    }

    .roll:hover {
      background: color-mix(in srgb, var(--accent) 22%, transparent);
    }
  }
</style>
