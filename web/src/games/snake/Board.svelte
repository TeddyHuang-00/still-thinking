<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'
  import type { Direction, SnakeDesk } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import { angle, between, CELL, line, middle, stretch } from './way'

  interface Props {
    board: SnakeDesk['board']
    helped: SnakeDesk['helped']
    paid: SnakeDesk['paid']
    onturn: (direction: Direction) => void
    ontap: () => void
  }

  let { board, helped, paid, onturn, ontap }: Props = $props()

  /** How far a finger must move for a turn, in pixels. */
  const SWIPE = 18
  /** How long a step takes that wasn't made at a steady speed, in milliseconds. */
  const STEP = 90
  /** The longest that a step may take. A slow helper hops from cell to cell. */
  const HOP = 220
  /** Steps to catch up with. If there are more, nobody was looking. */
  const MOST_WAITING = 6

  const skin = $derived(appearance.theme!.skins.snake)
  const words = $derived(later.snake)
  /** What is drawn, which may lag behind the engine by a few milliseconds. */
  let shown = $state.raw(untrack(() => board))
  /** How much of the last step can be seen, from 0 to 1. */
  let share = $state(1)
  /** Counts the times that the tail has become the head. */
  let turns = $state(0)
  /** The cell that the tail left with that step. */
  let left = $state<number>()

  const side = $derived(shown.side)

  // Steps never arrive quite on time. So each is drawn from the moment that the
  // one before it ends, and lasts until the next is due. That way the snake gets
  // to the middle of a cell just when the engine makes its next turn there.
  const waiting: SnakeDesk['board'][] = []
  let frame: number | undefined
  let [begins, lasts] = [0, 0]

  $effect.pre(() => {
    const next = board
    untrack(() => {
      if (next === shown || next === waiting.at(-1)) return
      if (waiting.length >= MOST_WAITING) waiting.length = 0
      waiting.push(next)
      if (frame === undefined && begin(performance.now())) frame = requestAnimationFrame(draw)
    })
  })

  /** Shows the next step that can be seen, if there is one. */
  function begin(now: number): boolean {
    while (waiting.length > 0) {
      const [before, next] = [shown, waiting.shift()!]
      shown = next
      if (next.moves === before.moves && next.number === before.number) continue
      const single = next.number === before.number && next.moves === before.moves + 1
      const tail = before.body.at(-1)
      // Usually the neck is where the head was before.
      const turned = single && next.body[1] !== before.body[0]
      if (turned) turns++
      left = single && !turned && tail !== next.body.at(-1) ? tail : undefined
      share = 1
      if (!single || turned || prefersReducedMotion.current) continue
      begins = now
      const pace = next.status === 'live' ? next.pace : helped
      lasts = pace ? Math.min(1000 / pace, HOP) : STEP
      // Makes up for a delay little by little.
      lasts *= 0.95 ** waiting.length
      share = 0
      return true
    }
    return false
  }

  function draw(time: number) {
    frame = undefined
    // The quickest snakes make more than one step between two frames.
    while (time >= begins + lasts) {
      if (begin(begins + lasts)) continue
      share = 1
      return
    }
    share = Math.max(0, (time - begins) / lasts)
    frame = requestAnimationFrame(draw)
  }

  onDestroy(() => frame !== undefined && cancelAnimationFrame(frame))

  const [neck, head] = $derived([shown.body[1]!, shown.body[0]!])
  const heads = $derived(between(neck, head, side, share))
  const body = $derived(line(shown.body.slice(1), side))
  const front = $derived(stretch(neck, head, side, share))
  const back = $derived(
    left === undefined ? undefined : stretch(shown.body.at(-1)!, left, side, 1 - share),
  )

  /** Every part of the body follows the one before it, into the cell where that was. */
  const parts = $derived((1 - share) * CELL)

  /** The tail that was just lost to a crash. */
  const lost = $derived.by(() => {
    const cells = shed
    return cells && shown.status === 'shed' ? line(cells, side) : undefined
  })
  let shed = $state.raw<number[]>()
  let whole = untrack(() => shown.body)
  $effect.pre(() => {
    const [before, now] = [whole, shown.body]
    whole = now
    if (shown.status === 'shed' && now.length < before.length) shed = before.slice(now.length - 1)
  })

  /** What the last bite paid, shown where it was. */
  let gain = $state.raw<{ number: number; label: string; x: number; y: number }>()
  let seen = untrack(() => paid.number)
  $effect(() => {
    const { number, earned } = paid
    if (number === seen) return
    seen = number
    if (earned.charge <= 0) return
    const at = untrack(() => middle(head, side))
    // Stays inside the court, also at its edges.
    const [x, y] = [Math.min(Math.max(at.x, 15), side * CELL - 15), Math.max(at.y, 18)]
    gain = { number, label: `+${text.amount(earned.charge)}`, x, y }
  })

  const place = (cell: number) => words.place(Math.floor(cell / side) + 1, (cell % side) + 1)
  // Nobody can listen to this in time while the snake is moving.
  const situation = $derived(
    shown.status === 'live'
      ? ''
      : words.situation(
          place(head),
          words.headings[shown.heading],
          shown.food.map(({ cell }) => place(cell)),
        ),
  )

  let from: { x: number; y: number; id: number } | undefined
  let swiped = false

  function onpointerdown(event: PointerEvent) {
    if (!event.isPrimary) return
    from = { x: event.clientX, y: event.clientY, id: event.pointerId }
    swiped = false
  }

  function onpointermove(event: PointerEvent) {
    if (!from || event.pointerId !== from.id) return
    const [dx, dy] = [event.clientX - from.x, event.clientY - from.y]
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return
    // A finger that stays down can make one turn after the other.
    from = { ...from, x: event.clientX, y: event.clientY }
    swiped = true
    if (Math.abs(dx) > Math.abs(dy)) onturn(dx > 0 ? 'right' : 'left')
    else onturn(dy > 0 ? 'down' : 'up')
  }

  function onpointerup(event: PointerEvent) {
    if (from && event.pointerId === from.id && !swiped) ontap()
    from = undefined
  }
</script>

<svelte:window onpointercancel={() => (from = undefined)} />

<div class="fit">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class={['court', shown.status, { open: shown.open }]}
    {onpointerdown}
    {onpointermove}
    {onpointerup}
    data-head={board.body[0]}
  >
    <svg viewBox="0 0 {side * CELL} {side * CELL}" aria-hidden="true">
      <defs>
        <pattern id="squares" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
          <circle cx={CELL / 2} cy={CELL / 2} r="0.55" />
        </pattern>
      </defs>
      {#if skin.court}
        <skin.court
          food={shown.food.map(({ cell, left }) => ({ cell, golden: left !== null }))}
          {side}
        />
      {/if}
      <rect width="100%" height="100%" fill="url(#squares)" />
      {#each shown.food as { cell, left: moves } (cell)}
        {const { x, y } = $derived(middle(cell, side))}
        <g transform="translate({x} {y})">
          <g class="food">
            <skin.food golden={moves === null ? undefined : moves / shown.goldenLasts} />
          </g>
        </g>
      {/each}
      {#if lost}<g class="lost"><skin.body way={lost} parts={0} /></g>{/if}
      {#key shown.number}
        <g class="snake">
          <skin.body way={front} />
          {#if back}<skin.body way={back} {parts} />{/if}
          <skin.body way={body} {parts} />
          {#each heads as { x, y }, at (at)}
            <g transform="translate({x} {y}) rotate({angle[shown.heading]})"><skin.head /></g>
          {/each}
        </g>
      {/key}
      {#if turns > 0}
        {const { x, y } = $derived(middle(head, side))}
        {#key turns}
          <g transform="translate({x} {y})"><circle class="turned" r="9" /></g>
        {/key}
      {/if}
      {#if gain}
        {#key gain.number}
          <text class="gain" x={gain.x} y={gain.y - 8}>{gain.label}</text>
        {/key}
      {/if}
    </svg>
  </div>
  <p class="visually-hidden">{words.court(side)}. {situation}</p>
</div>

<style>
  .fit {
    position: relative;
    container-type: inline-size;
    width: 100%;
  }

  .court {
    box-sizing: border-box;
    width: min(100cqi, max(100dvh - var(--around-board, 12rem), 15rem), 34rem);
    aspect-ratio: 1;
    margin-inline: auto;
    border: var(--frame-width) solid var(--outline);
    background: var(--surface);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: pointer;
  }

  /* A wall with gaps lets the snake through. */
  .open {
    border-style: dashed;
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  pattern circle {
    fill: var(--line);
  }

  .food {
    animation: drop 220ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  @keyframes drop {
    from {
      opacity: 0;
      scale: 0.5;
    }
  }

  .snake {
    transition: opacity 250ms ease;
  }

  .crashed .snake {
    opacity: 0.4;
  }

  .crashed svg,
  .shed svg {
    animation: bump 180ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  @keyframes bump {
    30% {
      translate: 0 1.2%;
    }

    60% {
      translate: 0 -0.6%;
    }
  }

  .lost {
    opacity: 0;
    animation: lose 500ms ease-out;
  }

  @keyframes lose {
    from {
      opacity: 0.7;
    }
  }

  /* Points out where the head has gone. */
  .turned {
    fill: none;
    stroke: var(--accent);
    stroke-width: 1.4;
    opacity: 0;
    pointer-events: none;
    animation: turned 420ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  @keyframes turned {
    from {
      opacity: 1;
      scale: 0.5;
    }
  }

  .gain {
    fill: var(--text);
    stroke: var(--surface);
    stroke-width: 2;
    paint-order: stroke;
    font-size: 6.5px;
    font-weight: 800;
    text-anchor: middle;
    opacity: 0;
    pointer-events: none;
    animation: gain 700ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  @keyframes gain {
    from {
      opacity: 0;
      translate: 0 6px;
    }

    25%,
    70% {
      opacity: 1;
      translate: 0;
    }

    to {
      opacity: 0;
      translate: 0 -1px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .food,
    .crashed svg,
    .shed svg {
      animation: none;
    }

    .turned {
      animation-name: fade;
    }

    @keyframes fade {
      from {
        opacity: 1;
      }
    }

    .gain {
      animation-name: show;
    }

    @keyframes show {
      25%,
      70% {
        opacity: 1;
      }
    }
  }
</style>
