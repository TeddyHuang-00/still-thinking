<script lang="ts">
  import { untrack } from 'svelte'
  import type { ReversiView, Side } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'

  interface Props {
    view: ReversiView
    /** The square that somebody else would take. */
    hint: number | null
    onput: (cell: number) => void
  }

  let { view, hint, onput }: Props = $props()

  /** Milliseconds until discs one square further away turn over too. */
  const WAVE = 55

  const words = $derived(later.reversi)
  const width = $derived(view.width)
  const rows = $derived(
    Array.from({ length: width }, (_, row) =>
      Array.from({ length: width }, (_, column) => row * width + column),
    ),
  )
  const turns = $derived(new Map(view.moves.map((move) => [move.cell, move.turns])))

  /** Milliseconds until each disc that has just changed sides turns over. */
  let delays = $state.raw(new Map<number, number>())
  let last: { discs: (Side | null)[]; latest: number | null } | undefined
  // Before the page is updated, so that discs know whether they are new or turn over.
  $effect.pre(() => {
    const { discs, latest } = view
    untrack(() => {
      if (last && last.discs !== discs && last.discs.length === discs.length) {
        const from = latest ?? 0
        const away = (cell: number) =>
          Math.max(
            Math.abs(Math.floor(cell / width) - Math.floor(from / width)),
            Math.abs((cell % width) - (from % width)),
          )
        const turned = discs.flatMap((side, cell) =>
          side && last!.discs[cell] && last!.discs[cell] !== side ? [cell] : [],
        )
        delays = new Map(turned.map((cell) => [cell, away(cell) * WAVE]))
      } else if (last?.discs !== discs) {
        delays = new Map()
      }
      last = { discs, latest }
    })
  })

  let grid: HTMLElement
  let cursor = $state(0)
  /** The one square that Tab reaches. Arrow keys move from there. */
  const current = $derived(Math.min(cursor, view.discs.length - 1))
  /** The square under the pointer, or the one with the focus. */
  let aimed = $state<number>()
  const turning = $derived(new Set(aimed === undefined ? [] : turns.get(aimed)))

  function describe(cell: number): string {
    const disc = view.discs[cell]
    const move = turns.get(cell)
    const what = disc ? words[disc] : move ? words.turns(move.length) : words.empty
    const more = cell === hint ? words.hinted(what) : what
    return text.mines.square(Math.floor(cell / width) + 1, (cell % width) + 1, more)
  }

  const cellAt = (event: Event) => {
    const cell = (event.target as Element).closest<HTMLElement>('[data-cell]')?.dataset.cell
    return cell === undefined ? undefined : Number(cell)
  }

  function onclick(event: MouseEvent) {
    const cell = cellAt(event)
    if (cell === undefined) return
    cursor = cell
    if (turns.has(cell)) onput(cell)
  }

  function onpointerover(event: PointerEvent) {
    if (event.pointerType !== 'touch') aimed = cellAt(event)
  }

  function onfocusin(event: FocusEvent) {
    if ((event.target as Element).matches(':focus-visible')) aimed = cellAt(event)
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const [row, column] = [Math.floor(current / width), current % width]
    const targets: Record<string, number | false> = {
      ArrowLeft: column > 0 && current - 1,
      ArrowRight: column < width - 1 && current + 1,
      ArrowUp: row > 0 && current - width,
      ArrowDown: row < width - 1 && current + width,
      Home: row * width,
      End: row * width + width - 1,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    if (target === false) return
    cursor = target
    grid.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus()
  }
</script>

<div class="fit">
  <div
    bind:this={grid}
    class="grid"
    role="grid"
    tabindex="-1"
    aria-label={text.games.reversi}
    style:--columns={width}
    {onclick}
    {onkeydown}
    {onpointerover}
    onpointerleave={() => (aimed = undefined)}
    {onfocusin}
    onfocusout={() => (aimed = undefined)}
  >
    {#each rows as row, at (at)}
      <div class="row" role="row">
        {#each row as cell (cell)}
          {const disc = $derived(view.discs[cell])}
          <button
            type="button"
            role="gridcell"
            class={{ free: turns.has(cell), hinted: cell === hint }}
            data-cell={cell}
            tabindex={cell === current ? 0 : -1}
            aria-label={describe(cell)}
            aria-disabled={!turns.has(cell)}
          >
            {#key disc}
              {#if disc}
                <span
                  class={[
                    'disc',
                    disc,
                    { turned: delays.has(cell), latest: cell === view.latest },
                    { turning: turning.has(cell) },
                  ]}
                  style:--delay="{delays.get(cell) ?? 0}ms"
                ></span>
              {/if}
            {/key}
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
    --down: calc((100dvh - var(--around-board, 12rem) - 9rem) / var(--columns));
    --cell: round(
      down,
      min(var(--room) / var(--columns), max(var(--down), 34px), 26rem / var(--columns)),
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
    grid-template-columns: repeat(var(--columns), var(--cell));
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
    cursor: default;
  }

  .free {
    cursor: pointer;
  }

  /* Where a disc may go. All sizes here are whole pixels, or else circles aren't round. */
  .free::before {
    width: calc(100% - 2 * round(38%, 1px));
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--free, var(--text));
    opacity: 0.3;
    transition: scale 120ms ease-out;
    content: '';
  }

  .hinted::before {
    width: calc(100% - 2 * round(17%, 1px));
    border: max(2px, round(down, var(--cell) * 0.06, 1px)) dashed var(--free, var(--text));
    background: none;
    opacity: 0.75;
  }

  .disc {
    display: grid;
    place-items: center;
    width: calc(100% - 2 * round((100% - var(--disc-size, 78%)) / 2, 1px));
    aspect-ratio: 1;
    border: var(--disc-rim, max(2px, round(down, var(--cell) * 0.06, 1px))) solid
      var(--disc-edge, var(--text));
    border-radius: 50%;
    background: var(--material, none), var(--face);
    box-shadow: var(--disc-shadow, none);
    animation: put 160ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .you {
    --face: var(--full, var(--text));
    --back: var(--pale, var(--surface));
  }

  .them {
    --face: var(--pale, var(--surface));
    --back: var(--full, var(--text));
  }

  .turned {
    animation: turn 280ms ease-in-out var(--delay) backwards;
  }

  /* The last disc that somebody has put here, and those that would turn over. */
  .disc::after {
    width: calc(100% - 2 * round(37%, 1px));
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--back);
    opacity: 0;
    transition:
      opacity 120ms ease-out,
      scale 120ms ease-out;
    content: '';
  }

  .latest::after {
    opacity: 1;
  }

  .turning::after {
    opacity: 1;
    scale: 2.4;
  }

  @keyframes put {
    from {
      opacity: 0;
      scale: 0.8;
    }
  }

  @keyframes turn {
    0% {
      background-color: var(--back);
      scale: 1 1;
    }

    50% {
      background-color: var(--back);
      scale: 0 1.06;
    }

    50.1% {
      background-color: var(--face);
      scale: 0 1.06;
    }
  }

  button:focus-visible {
    z-index: 1;
    outline: 3px solid var(--text);
    outline-offset: 0;
    box-shadow: 0 0 0 5px var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    .free:not(.hinted):hover::before {
      scale: 1.9;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .disc,
    .turned {
      animation: none;
    }
  }
</style>
