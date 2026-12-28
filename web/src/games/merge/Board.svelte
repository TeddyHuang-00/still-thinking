<script lang="ts">
  import type { Direction, MergeDesk } from '../../engine/protocol'
  import { later } from '../../text/later'
  import { WILD } from './tile'
  import Tile from './Tile.svelte'

  interface Props {
    board: MergeDesk['board']
    /** How many steps higher new tiles start. */
    seeds: number
    /** Whether to pick a tile to smash, instead of sliding. */
    smashing: boolean
    onslide: (direction: Direction) => void
    onsmash: (cell: number) => void
  }

  let { board, seeds, smashing, onslide, onsmash }: Props = $props()

  /** How far a finger must move, in pixels. */
  const SWIPE = 22

  const words = $derived(later.merge)
  // Merged tiles stay until the next move, under the tile they became.
  const tiles = $derived(
    [
      ...board.gone.map((tile) => ({ ...tile, gone: true })),
      ...board.tiles.map((tile) => ({ ...tile, gone: false })),
    ].sort((a, b) => a.id - b.id),
  )
  const rows = $derived(
    Array.from({ length: board.side }, (_, y) =>
      Array.from({ length: board.side }, (_, x) => {
        const found = board.tiles.find((tile) => tile.cell === y * board.side + x)
        return found ? name(found.power) : words.empty
      }),
    ),
  )

  const name = (power: number) => (power === WILD ? words.wild : String(2 ** power))

  let from: { x: number; y: number; id: number } | undefined

  function onpointerdown(event: PointerEvent) {
    if (event.isPrimary && !smashing)
      from = { x: event.clientX, y: event.clientY, id: event.pointerId }
  }

  function onpointermove(event: PointerEvent) {
    if (!from || event.pointerId !== from.id) return
    const [dx, dy] = [event.clientX - from.x, event.clientY - from.y]
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return
    // Moves as soon as the direction is clear, without waiting for release.
    from = undefined
    if (Math.abs(dx) > Math.abs(dy)) onslide(dx > 0 ? 'right' : 'left')
    else onslide(dy > 0 ? 'down' : 'up')
  }
</script>

<svelte:window onpointerup={() => (from = undefined)} onpointercancel={() => (from = undefined)} />

<div class="fit" style:--side={board.side}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="grid" {onpointerdown} {onpointermove}>
    {#each { length: board.side * board.side } as _, cell (cell)}
      <span class="hole"></span>
    {/each}
    <!-- Tiles crumble one by one, but a whole old board just makes way. -->
    {#key board.number}
      {#each tiles as { gone, ...tile } (tile.id)}
        <Tile {tile} {gone} side={board.side} best={board.best} {seeds} />
      {/each}
    {/key}
    {#if smashing}
      {#each board.tiles as tile (tile.id)}
        <button
          type="button"
          class="target"
          data-smash={tile.cell}
          style:--x={tile.cell % board.side}
          style:--y={Math.floor(tile.cell / board.side)}
          aria-label={words.tile(name(tile.power))}
          onclick={() => onsmash(tile.cell)}
        ></button>
      {/each}
    {/if}
  </div>
  <div class="visually-hidden" role="group" aria-label={words.board}>
    {#each rows as row, y (y)}<p data-row={y}>{words.row(y + 1, row)}</p>{/each}
  </div>
</div>

<style>
  .fit {
    position: relative;
    container-type: inline-size;
    width: 100%;
  }

  .grid {
    --gap: 6px;
    --outside: calc((var(--side) + 1) * var(--gap) + 2 * var(--frame-width));
    --room: calc(
      min(100cqi, max(100dvh - var(--around-board, 12rem), 17rem), 30rem) - var(--outside)
    );
    --cell: round(down, calc(var(--room) / var(--side)), 1px);

    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--side), var(--cell));
    grid-auto-rows: var(--cell);
    gap: var(--gap);
    width: max-content;
    margin-inline: auto;
    padding: var(--gap);
    border: var(--frame-width) solid var(--outline);
    /* As round as the tiles, unless the frame is as heavy as in print. */
    border-radius: max(0px, calc(2 * (var(--radius) - var(--frame-width))));
    background: var(--surface);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: grab;
    isolation: isolate;
  }

  .hole {
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--line) 45%, transparent);
  }

  .target {
    position: absolute;
    top: var(--gap);
    left: var(--gap);
    width: var(--cell);
    height: var(--cell);
    translate: calc(var(--x) * (var(--cell) + var(--gap)))
      calc(var(--y) * (var(--cell) + var(--gap)));
  }

  /* Between the tiles, because a wild tile is as dark as the line. */
  .target {
    border: 0;
    border-radius: var(--radius);
    outline: 3px dashed var(--text);
    outline-offset: 1px;
    background: none;
    cursor: pointer;
  }

  @media (hover: hover) and (pointer: fine) {
    .target:hover {
      background: color-mix(in srgb, var(--danger) 45%, transparent);
    }
  }
</style>
