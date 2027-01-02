<script lang="ts">
  import { untrack } from 'svelte'
  import { engine } from '../../engine/client.svelte'
  import type { ReversiView } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { gridKey } from '../../ui/keys'

  interface Props {
    view: ReversiView
    onput: (cell: number) => void
  }

  let { view, onput }: Props = $props()

  /** Milliseconds until discs one square further away turn over too. */
  const WAVE = 55

  const words = $derived(later.reversi)
  const width = $derived(view.width)
  const rows = $derived(
    Array.from({ length: width }, (_, row) =>
      Array.from({ length: width }, (_, column) => row * width + column),
    ),
  )
  const manual = $derived(engine.noHelp('reversi'))
  const turns = $derived(new Map(view.moves.map((move) => [move.cell, move.turns])))

  // Each keyed disc takes its delay once, when its side changes. The next hint
  // or change in prize value can arrive before a flip has even started.
  let previous: ReversiView['discs'] = []
  $effect(() => {
    previous = view.discs
  })

  function flipDelay(cell: number) {
    const { discs, latest, width } = view
    if (latest === null || previous.length !== discs.length || !previous[cell]) return
    const row = Math.abs(Math.floor(cell / width) - Math.floor(latest / width))
    const column = Math.abs((cell % width) - (latest % width))
    return Math.max(row, column) * WAVE
  }

  let grid: HTMLElement
  let cursor = $state(0)
  /** The one square that Tab reaches. Arrow keys move from there. */
  const current = $derived(Math.min(cursor, view.discs.length - 1))
  /** The square under the pointer, or the one with the focus. */
  let aimed = $state<number>()
  const turning = $derived(new Set(manual || aimed === undefined ? [] : turns.get(aimed)))

  function describe(cell: number): string {
    const disc = view.discs[cell]
    const move = !manual && turns.get(cell)
    const what = disc ? words[disc] : move ? words.turns(move.length) : words.empty
    const more = cell === view.hint ? words.hinted(what) : what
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
    const key = gridKey(event, 'reversi')
    if (!key) return
    const [row, column] = [Math.floor(current / width), current % width]
    const targets: Record<string, number | false> = {
      left: column > 0 && current - 1,
      right: column < width - 1 && current + 1,
      up: row > 0 && current - width,
      down: row < width - 1 && current + width,
      home: row * width,
      end: row * width + width - 1,
    }
    const target = targets[key]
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
            class={{ free: !manual && turns.has(cell), hinted: !manual && cell === view.hint }}
            data-cell={cell}
            tabindex={cell === current ? 0 : -1}
            aria-label={describe(cell)}
            aria-disabled={!turns.has(cell)}
          >
            {#key disc}
              {#if disc}
                {const delay = untrack(() => flipDelay(cell))}
                <span
                  class={[
                    'disc',
                    disc,
                    { turned: delay !== undefined, latest: cell === view.latest },
                    { turning: turning.has(cell) },
                  ]}
                  style:--delay="{delay ?? 0}ms"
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
    --flip: 280ms;
    animation:
      turn var(--flip) ease-in-out var(--delay) backwards,
      reverse-face calc(var(--flip) / 2) step-end var(--delay) backwards;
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

  /* Keep the original face until the disc is edge-on. Some themes distinguish
     the two sides by their shape as well as their colour. */
  @keyframes reverse-face {
    from {
      background-color: var(--reverse-colour, var(--back));
      border-radius: var(--reverse-radius, 50%);
      mask-image: var(--reverse-mask, none);
    }
  }

  @keyframes turn {
    50% {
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
