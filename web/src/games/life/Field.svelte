<script lang="ts">
  import type { GameId, LifeView } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { gridKey } from '../../ui/keys'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'

  interface Props {
    view: LifeView
    /** What the next cell looks like. */
    colour?: GameId
    onput: (cell: number, game: GameId | null) => void
    /** Goes back to what was placed. */
    onstop: () => void
  }

  let { view, colour, onput, onstop }: Props = $props()

  const words = $derived(later.life)
  const width = $derived(view.width)
  /** Rows and columns around the plot where nothing may be placed. */
  const edge = $derived((width - view.plot) / 2)
  const placing = $derived(view.step === null)
  const full = $derived(view.cells.filter(Boolean).length >= view.seeds)
  const rows = $derived(
    Array.from({ length: width }, (_, row) =>
      Array.from({ length: width }, (_, column) => row * width + column),
    ),
  )

  const isInside = (cell: number) => {
    const [row, column] = [Math.floor(cell / width), cell % width]
    const last = edge + view.plot
    return row >= edge && row < last && column >= edge && column < last
  }

  let grid: HTMLElement
  let cursor = $state<number>()
  /** The one square that Tab reaches. Arrow keys move from there. */
  const current = $derived(cursor ?? (width / 2) * width + width / 2)

  function describe(cell: number, game: GameId | null) {
    const [row, column] = [Math.floor(cell / width) - edge, (cell % width) - edge]
    const what = game ? words.cell(text.games[game]) : words.empties
    return text.mines.square(row + 1, column + 1, what)
  }

  function onclick(event: MouseEvent) {
    if (!placing) return onstop()
    const button = (event.target as Element).closest<HTMLElement>('[data-cell]')
    const cell = Number(button?.dataset.cell)
    if (!button || !colour || !isInside(cell)) return
    cursor = cell
    const there = view.cells[cell]
    if (there === colour) onput(cell, null)
    else if (there || !full) onput(cell, colour)
  }

  function onkeydown(event: KeyboardEvent) {
    const key = gridKey(event, 'life')
    if (!key) return
    const step = { left: -1, right: 1, up: -width, down: width }[key]
    if (!step) return
    event.preventDefault()
    if (!isInside(current + step)) return
    cursor = current + step
    grid.querySelector<HTMLElement>(`[data-cell="${cursor}"]`)?.focus()
  }
</script>

<!-- Everything can be done from the squares and the buttons below them, too. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="fit" {onclick}>
  <div
    class={['bed', { placing, full, open: view.isOpen }]}
    style:--columns={width}
    style:--plot={view.plot}
  >
    <div class="window">
      <div
        bind:this={grid}
        class="grid"
        role="grid"
        tabindex="-1"
        aria-label={text.games.life}
        style:--next={colour ? `var(--${colour}-accent)` : undefined}
        {onkeydown}
      >
        {#each rows as row, at (at)}
          <div class="row" role="row" aria-hidden={!row.some(isInside)}>
            {#each row as cell (cell)}
              {const game = $derived(view.cells[cell] ?? null)}
              {const later = $derived(view.later?.[cell])}
              <button
                type="button"
                role="gridcell"
                class={{ inside: isInside(cell), alive: game, later }}
                data-cell={cell}
                data-game={game}
                tabindex={placing && cell === current ? 0 : -1}
                aria-hidden={!isInside(cell)}
                aria-label={isInside(cell) ? describe(cell, game) : undefined}
                style:--colour={game ? `var(--${game}-accent)` : undefined}
                style:--on-colour={game ? `var(--${game}-on-accent)` : undefined}
                style:--later={later ? `var(--${later}-accent)` : undefined}
              >
                {#if placing && game}<Icon path={pageIcons[game]} />{/if}
              </button>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </div>
</div>

<style>
  .fit {
    container-type: inline-size;
    width: 100%;
  }

  .bed {
    /* The lines between the squares are as wide as everywhere, unless a theme says otherwise. */
    --lane: var(--path, var(--line-width));
    --room: calc(100cqi - 2 * var(--frame-width) - (var(--columns) - 1) * var(--lane));
    --down: calc((100dvh - var(--around-board, 12rem) - 3.5rem) / var(--columns));
    --cell: round(down, min(var(--room) / var(--columns), max(var(--down), 18px), 30px), 1px);

    width: max-content;
    margin-inline: auto;
    border: var(--frame-width) solid var(--outline);
    background: var(--surface);
  }

  /* Nothing stops anybody here. */
  .open {
    border-style: dashed;
  }

  .window {
    overflow: hidden;
  }

  .grid {
    display: grid;
    gap: var(--lane);
    background: color-mix(in srgb, var(--line) 45%, var(--surface));
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 420ms cubic-bezier(0.77, 0, 0.175, 1);
  }

  /* While cells are placed, only the plot in the middle is in sight. */
  .placing .grid {
    background: var(--line);
    scale: calc(var(--columns) / var(--plot));
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--cell));
    gap: var(--lane);
  }

  button {
    display: grid;
    place-items: center;
    width: var(--cell);
    height: var(--cell);
    padding: 0;
    border: 0;
    background: var(--surface);
    color: var(--on-colour);
    cursor: pointer;
    /* Whoever dies fades away, while new ones are there at once. */
    transition: background-color 420ms ease-out;
  }

  .alive {
    background: var(--colour);
    transition-duration: 70ms;
  }

  button :global(svg) {
    width: 72%;
    height: 72%;
  }

  /* Who will be alive some steps later */
  .later::after {
    grid-area: 1 / 1;
    width: 30%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--later);
    content: '';
  }

  .alive.later::after {
    place-self: end;
    width: 24%;
    margin: 6%;
    background: var(--on-colour);
  }

  button > :global(svg) {
    grid-area: 1 / 1;
  }

  button:focus-visible {
    z-index: 1;
    outline: 2px solid var(--text);
    outline-offset: 0;
    box-shadow: 0 0 0 3px var(--background);
  }

  .placing.full button:not(.alive) {
    cursor: default;
  }

  @media (hover: hover) and (pointer: fine) {
    .placing:not(.full) button:not(.alive):hover {
      background: color-mix(in srgb, var(--next) 45%, var(--surface));
      transition-duration: 70ms;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .grid {
      transition: none;
    }
  }
</style>
