<script lang="ts">
  import { untrack } from 'svelte'
  import type { TransitionConfig } from 'svelte/transition'
  import { quintOut } from 'svelte/easing'
  import { prefersReducedMotion } from 'svelte/motion'
  import type { SudokuView } from '../../engine/protocol'
  import { later } from '../../text/later'
  import { gridKey } from '../../ui/keys'
  import { appearance } from '../../themes/appearance.svelte'
  import { digitsIn, finished, units } from './units'

  interface Props {
    view: SudokuView
    /** Whether the diagonals hold every digit, too. */
    diagonals: boolean
    /** The cell that the next digit goes to. */
    chosen: number
    /** The digit that lights up everywhere. */
    lit: number
    onchoose: (cell: number) => void
  }

  let { view, diagonals, chosen, lit, onchoose }: Props = $props()

  /** Milliseconds for a wave to get one cell further. */
  const WAVE = 28

  const words = $derived(later.sudoku)
  const Digit = $derived(appearance.theme!.skins.sudokuDigit)
  const side = $derived(view.side)
  const [width, height] = $derived(view.part)
  const all = $derived(units(side, [width, height], diagonals))
  const near = $derived(new Set(all.filter((unit) => unit.includes(chosen)).flat()))
  const row = (cell: number) => Math.floor(cell / side)
  const column = (cell: number) => cell % side
  const rows = $derived(
    Array.from({ length: side }, (_, row) =>
      Array.from({ length: side }, (_, column) => row * side + column),
    ),
  )

  /** Where the last change began, so that others follow in a wave. */
  let origin = 0
  const delay = (cell: number) =>
    WAVE * Math.hypot(row(cell) - row(origin), column(cell) - column(origin))

  let lights = $state.raw<{ id: number; cells: number[] }[]>([])
  let last: { number: number; digits: number[] } | undefined
  let nextId = 0
  // Before the page is updated, so that new digits know when to appear.
  $effect.pre(() => {
    const { number, digits } = view
    untrack(() => {
      if (last?.number !== number) {
        origin = 0
        lights = []
      } else {
        const changed = digits.flatMap((digit, cell) =>
          digit === last!.digits[cell] ? [] : [cell],
        )
        if (changed.length > 0 && !changed.includes(origin)) {
          origin = changed.includes(chosen) ? chosen : changed[0]!
        }
        const cells = finished(last.digits, digits, all)
        if (cells.length > 0 && !document.hidden) lights = [...lights, { id: nextId++, cells }]
      }
      last = { number, digits }
    })
  })

  const write = (_: Element, cell: number): TransitionConfig => ({
    duration: 240,
    delay: delay(cell),
    easing: quintOut,
    css: (t) =>
      prefersReducedMotion.current
        ? `opacity: ${t}`
        : `opacity: ${Math.min(1, 2 * t)}; scale: ${0.6 + 0.4 * t}`,
  })

  function describe(cell: number): string {
    const { contents } = words
    const digit = view.digits[cell]!
    const wrong = digitsIn(view.wrong[cell]!)
    const marks = view.marks && digitsIn(view.marks[cell]!)
    const what =
      digit > 0
        ? contents[view.given[cell] ? 'given' : 'written'](digit)
        : [
            marks ? contents.marks(marks) : contents.empty,
            ...(wrong.length > 0 ? [contents.wrong(wrong)] : []),
          ].join(', ')
    return words.cell(row(cell) + 1, column(cell) + 1, what)
  }

  let grid: HTMLElement

  function choose(cell: number) {
    origin = cell
    onchoose(cell)
  }

  function onkeydown(event: KeyboardEvent) {
    const key = gridKey(event, 'sudoku')
    if (!key) return
    const [y, x] = [row(chosen), column(chosen)]
    const targets: Record<string, number> = {
      left: chosen - (x > 0 ? 1 : 0),
      right: chosen + (x < side - 1 ? 1 : 0),
      up: chosen - (y > 0 ? side : 0),
      down: chosen + (y < side - 1 ? side : 0),
      home: y * side,
      end: y * side + side - 1,
    }
    const target = targets[key]
    if (target === undefined) return
    event.preventDefault()
    choose(target)
    grid.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus()
  }
</script>

<div class="fit" style:--side={side}>
  <div
    bind:this={grid}
    class="grid"
    role="grid"
    tabindex="-1"
    aria-label={words.board(side)}
    {onkeydown}
  >
    {#each rows as cells, at (at)}
      <div class="row" role="row">
        {#each cells as cell (cell)}
          {const digit = $derived(view.digits[cell]!)}
          <button
            type="button"
            role="gridcell"
            data-cell={cell}
            tabindex={cell === chosen ? 0 : -1}
            aria-selected={cell === chosen}
            aria-label={describe(cell)}
            class={{ near: near.has(cell), lit: digit > 0 && digit === lit }}
            onclick={() => choose(cell)}
          >
            {#key `${view.number} ${digit}`}
              <span class="ink" in:write={cell}>
                {#if digit > 0}<Digit {digit} given={view.given[cell]!} />{/if}
              </span>
            {/key}
            {#if digit === 0}
              {const wrong = $derived(view.wrong[cell]!)}
              {const marks = $derived(view.marks?.[cell] ?? 0)}
              {#if wrong > 0 || marks > 0}
                <span class="marks" aria-hidden="true" style:--across={width}>
                  {#each { length: side }, at (at)}
                    {const bit = $derived(1 << at)}
                    <span
                      class={{ wrong: wrong & bit, match: marks & bit && at + 1 === lit }}
                      data-mark={(marks | wrong) & bit ? at + 1 : undefined}
                    ></span>
                  {/each}
                </span>
              {/if}
              {#key wrong}
                {#if wrong > 0}<span class="alarm"></span>{/if}
              {/key}
            {/if}
          </button>
        {/each}
      </div>
    {/each}
    {#if diagonals}
      <svg class="slants" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <!-- Not quite from corner to corner, since some looks have round ones. -->
        <path d="M.01 .01L.99 .99M.99 .01L.01 .99" />
      </svg>
    {/if}
    <!-- The lines around the boxes. -->
    <div class="rules" aria-hidden="true">
      {#each { length: side / width - 1 }, at (at)}
        <span class="down" style:--at={(at + 1) * width}></span>
      {/each}
      {#each { length: side / height - 1 }, at (at)}
        <span class="across" style:--at={(at + 1) * height}></span>
      {/each}
    </div>
    {#each lights as { id, cells } (id)}
      <div class="lights" aria-hidden="true">
        {#each cells as cell, at (cell)}
          <span
            style:grid-area="{row(cell) + 1} / {column(cell) + 1}"
            style:animation-delay="{delay(cell)}ms"
            onanimationend={() =>
              at === cells.length - 1 && (lights = lights.filter((light) => light.id !== id))}
          ></span>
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
    --room: calc(100cqi - 2 * var(--frame-width) - (var(--side) - 1) * var(--line-width));
    --cell: round(
      down,
      min(
        var(--room) / var(--side),
        max((100dvh - var(--around-board, 12rem)) / var(--side), 34px),
        34rem / var(--side),
        5.5rem
      ),
      1px
    );

    position: relative;
    display: grid;
    gap: var(--line-width);
    width: max-content;
    margin-inline: auto;
    border: var(--frame-width) solid var(--outline);
    background: var(--line);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--side), var(--cell));
    gap: var(--line-width);
  }

  button {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--cell);
    height: var(--cell);
    padding: 0;
    border: 0;
    background: var(--surface);
    cursor: pointer;
    transition: background-color 120ms ease;
  }

  .near {
    background: color-mix(in srgb, var(--accent) 7%, var(--surface));
  }

  .lit {
    background: color-mix(in srgb, var(--accent) 24%, var(--surface));
  }

  [aria-selected='true'] {
    background: color-mix(in srgb, var(--accent) 16%, var(--surface));
    box-shadow: inset 0 0 0 3px var(--accent);
  }

  .ink {
    display: grid;
    grid-area: 1 / 1;
  }

  .marks {
    display: grid;
    grid-area: 1 / 1;
    grid-template-columns: repeat(var(--across), 1fr);
    grid-auto-rows: 1fr;
    align-self: stretch;
    justify-self: stretch;
    padding: calc(var(--cell) * 0.07);
    color: var(--text-soft);
    font-size: max(calc(var(--cell) * 0.25), 9px);
    font-weight: 500;
    line-height: 1;
  }

  .marks > span {
    display: grid;
    place-items: center;
  }

  /* Not real text, since the name of the cell says the same in words. */
  [data-mark]::before {
    content: attr(data-mark);
  }

  .match {
    color: var(--accent);
    font-weight: 800;
  }

  .wrong {
    color: var(--danger);
    font-weight: 700;
    text-decoration: line-through;
  }

  .slants {
    width: 100%;
    height: 100%;
    fill: none;
    stroke: var(--accent);
    stroke-width: 2px;
    opacity: 0.4;
  }

  .slants path {
    vector-effect: non-scaling-stroke;
  }

  .slants,
  .rules,
  .lights {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .rules span {
    --thick: calc(var(--line-width) * 2 + 1px);

    position: absolute;
    background: var(--text);
  }

  .down {
    inset-block: 0;
    left: calc(var(--at) * var(--step) - (var(--line-width) + var(--thick)) / 2);
    width: var(--thick);
  }

  .across {
    inset-inline: 0;
    top: calc(var(--at) * var(--step) - (var(--line-width) + var(--thick)) / 2);
    height: var(--thick);
  }

  .lights {
    display: grid;
    grid-template: repeat(var(--side), var(--cell)) / repeat(var(--side), var(--cell));
    gap: var(--line-width);
  }

  .lights span {
    background: var(--accent);
    opacity: 0;
    animation: light 520ms ease-out;
  }

  @keyframes light {
    25% {
      opacity: 0.42;
    }
  }

  /* A wrong digit. */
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
    button:not([aria-selected='true'], .lit):hover {
      background: color-mix(in srgb, var(--accent) 13%, var(--surface));
    }
  }
</style>
