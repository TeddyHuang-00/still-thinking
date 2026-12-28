<script lang="ts">
  import { untrack } from 'svelte'
  import type { PipesView } from '../../engine/protocol'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import { between, met, sides, type Ends } from './turns'

  interface Props {
    view: PipesView
    /** Whether the left and right edges touch. Then each shows what lies beyond it. */
    wraps: boolean
    /** Does whatever the chosen tool does, or the opposite. */
    onmove: (cell: number, opposite: boolean) => void
    onleft: (cell: number) => void
  }

  let { view, wraps, onmove, onleft }: Props = $props()

  /** Milliseconds for the water to get one tile further, and for a wave of turns. */
  const WATER = 26
  const WAVE = 30
  const MOST_WATER = 700
  const HOLD_MS = 350

  const words = $derived(later.pipes)
  const Tile = $derived(appearance.theme!.skins.pipesTile)
  const width = $derived(view.width)
  const row = (cell: number) => Math.floor(cell / width)
  const column = (cell: number) => cell % width
  const rows = $derived(
    Array.from({ length: view.height }, (_, row) =>
      Array.from({ length: width }, (_, column) => row * width + column),
    ),
  )
  const loose = $derived(new Set(view.loose))

  /** How a tile is drawn: as it was at first, and turned since then. */
  interface Pose {
    ends: Ends
    quarters: number
    turnDelay: number
    waterDelay: number
  }

  let poses = $state.raw<Pose[]>([])
  let cursor = $state(0)
  /** The one tile that Tab reaches. Arrow keys move from there. */
  const current = $derived(Math.min(cursor, view.tiles.length - 1))
  let touched = -1
  let leftward = false
  let last: PipesView | undefined

  // Before the page is updated, so that tiles know when to turn and to fill.
  $effect.pre(() => {
    const next = view
    untrack(() => {
      const before = last?.number === next.number ? last : undefined
      const fresh = next.reach.map((steps, cell) =>
        steps !== null && typeof before?.reach[cell] !== 'number' ? steps : Infinity,
      )
      const first = Math.min(...fresh)
      // A long way takes no longer than a middling one.
      const farthest = Math.max(...fresh.filter(Number.isFinite), first)
      const pace = Math.min(WATER, MOST_WATER / Math.max(1, farthest - first))
      poses = next.tiles.map((ends, cell) => {
        const steps = fresh[cell]!
        const waterDelay = Number.isFinite(steps) ? 60 + (steps - first) * pace : 0
        const pose = before && poses[cell]
        if (!pose) return { ends, quarters: 0, turnDelay: 0, waterDelay }
        const turn = between(before.tiles[cell]!, ends, cell === touched && leftward)
        const byItself = turn !== 0 && cell !== touched && touched >= 0
        const away = Math.hypot(row(cell) - row(touched), column(cell) - column(touched))
        return {
          ends: pose.ends,
          quarters: pose.quarters + turn,
          turnDelay: byItself ? WAVE * away : 0,
          waterDelay,
        }
      })
      if (next !== last) touched = -1
      last = next
    })
  })

  function describe(cell: number): string {
    const ends = view.tiles[cell]!
    const out = sides.flatMap((bit, side) => (ends & bit ? [words.sides[side]!] : []))
    const pipe = loose.has(cell) ? words.rubber : words.leads(out)
    const state = view.reach[cell] === null ? words.dry : words.wet
    return words.cell(row(cell) + 1, column(cell) + 1, pipe, state)
  }

  let grid: HTMLElement

  function move(cell: number, opposite: boolean, left = false) {
    cursor = cell
    touched = cell
    leftward = opposite || left
    if (left) onleft(cell)
    else onmove(cell, opposite)
  }

  function cellAt(event: Event): number | undefined {
    const button = (event.target as Element).closest<HTMLElement>('[data-cell], [data-beyond]')
    return button ? Number(button.dataset.cell ?? button.dataset.beyond) : undefined
  }

  // Holding a finger down turns a tile the other way.
  const hold = { timer: 0, touch: false, done: false }

  function onpointerdown(event: PointerEvent) {
    const cell = cellAt(event)
    hold.touch = event.pointerType !== 'mouse'
    hold.done = false
    clearTimeout(hold.timer)
    if (cell === undefined || !hold.touch || !event.isPrimary || !view.bothWays) return
    hold.timer = window.setTimeout(() => {
      hold.done = true
      navigator.vibrate?.(12)
      move(cell, true)
    }, HOLD_MS)
  }

  const release = () => clearTimeout(hold.timer)

  function onclick(event: MouseEvent) {
    const cell = cellAt(event)
    // Clicks made with the keyboard have no click count.
    if (cell !== undefined && !(hold.done && event.detail > 0)) move(cell, false)
  }

  function oncontextmenu(event: MouseEvent) {
    event.preventDefault()
    const cell = cellAt(event)
    if (cell !== undefined && !hold.touch && view.bothWays) move(cell, true)
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const [y, x] = [row(current), column(current)]
    const targets: Record<string, number> = {
      ArrowLeft: x > 0 ? current - 1 : wraps ? current + width - 1 : current,
      ArrowRight: x < width - 1 ? current + 1 : wraps ? current - width + 1 : current,
      ArrowUp: current - (y > 0 ? width : 0),
      ArrowDown: current + (y < view.height - 1 ? width : 0),
      Home: y * width,
      End: y * width + width - 1,
    }
    const target = targets[event.key]
    if (target !== undefined) {
      event.preventDefault()
      cursor = target
      grid.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus()
    } else if (event.key.toLowerCase() === 'q' && view.bothWays) {
      move(current, false, true)
    }
  }
</script>

{#snippet pipe(cell: number)}
  {const pose = $derived(poses[cell]!)}
  {const rubber = $derived(loose.has(cell))}
  {#key view.number}
    <svg
      viewBox="0 0 10 10"
      style:--quarters={rubber ? 0 : pose.quarters}
      style:--turn-delay="{pose.turnDelay}ms"
    >
      <Tile
        ends={rubber ? met(view.tiles, cell, width, wraps) : pose.ends}
        wet={view.reach[cell] !== null}
        source={cell === view.source}
        loose={rubber}
      />
    </svg>
  {/key}
{/snippet}

{#snippet beyond(cell: number)}
  <span
    class="beyond"
    aria-hidden="true"
    data-beyond={cell}
    style:--water-delay="{poses[cell]!.waterDelay}ms"
  >
    {@render pipe(cell)}
  </span>
{/snippet}

<div class="fit" style:--columns={width + (wraps ? 2 : 0)} style:--rows={view.height}>
  <div
    bind:this={grid}
    class={['grid', { wraps, done: view.done }]}
    role="grid"
    tabindex="-1"
    aria-label={words.board(width, view.height)}
    {onclick}
    {onpointerdown}
    onpointerup={release}
    onpointercancel={release}
    {oncontextmenu}
    {onkeydown}
  >
    {#each rows as cells, at (at)}
      <div class="row" role="row">
        {#if wraps}{@render beyond(cells.at(-1)!)}{/if}
        {#each cells as cell (cell)}
          <button
            type="button"
            role="gridcell"
            data-cell={cell}
            tabindex={cell === current ? 0 : -1}
            aria-label={describe(cell)}
            class={{ wet: view.reach[cell] !== null }}
            style:--water-delay="{poses[cell]!.waterDelay}ms"
          >
            {@render pipe(cell)}
          </button>
        {/each}
        {#if wraps}{@render beyond(cells[0]!)}{/if}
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
    --cell: max(
      18px,
      round(
        down,
        min(
          (100cqi - 2 * var(--frame-width)) / var(--columns),
          max((100dvh - var(--around-board, 12rem)) / var(--rows), 32px),
          4.6rem
        ),
        1px
      )
    );

    position: relative;
    display: grid;
    width: max-content;
    margin-inline: auto;
    border: var(--frame-width) solid var(--outline);
    background: var(--surface);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--cell));
  }

  button {
    position: relative;
    display: block;
    width: var(--cell);
    height: var(--cell);
    padding: 0;
    border: 0;
    background: none;
    box-shadow: inset calc(-1 * var(--line-width)) calc(-1 * var(--line-width)) 0 var(--line);
    cursor: pointer;
    transition: background-color 120ms ease;
  }

  .done :is(button, .beyond) {
    cursor: default;
  }

  /* Without edges on the left and right, the frame only shows where the board starts
     again. */
  .wraps {
    border-inline: 0;
  }

  .wraps::after {
    position: absolute;
    inset: 0 var(--cell);
    border-inline: var(--frame-width) dashed var(--text);
    pointer-events: none;
    content: '';
  }

  .beyond {
    width: var(--cell);
    height: var(--cell);
    cursor: pointer;
    opacity: 0.35;
  }

  .wet {
    background: color-mix(in srgb, var(--accent) 10%, transparent);
    transition: background-color 200ms ease var(--water-delay);
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
    rotate: calc(var(--quarters) * 90deg);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    svg {
      --turning: rotate 170ms cubic-bezier(0.23, 1, 0.32, 1) var(--turn-delay);

      transition: var(--turning);
    }
  }

  button:focus-visible {
    z-index: 1;
    outline: 3px solid var(--text);
    outline-offset: 0;
    box-shadow: 0 0 0 5px var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    .grid:not(.done) button:hover {
      background: color-mix(in srgb, var(--accent) 20%, transparent);
      transition-delay: 0ms;
    }
  }
</style>
