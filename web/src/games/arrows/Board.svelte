<script lang="ts">
  import { untrack } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'
  import type { ArrowsView, ArrowView } from '../../engine/protocol'
  import { times } from '../../text/format'
  import { later } from '../../text/later'
  import { directions } from '../../ui/keys'
  import Arrow from './Arrow.svelte'
  import { closest, nextTo, obstacle, toEdge, wayOf } from './way'

  interface Props {
    view: ArrowsView
    /** Whether the chosen tool sends off arrows whatever is in their way. */
    forced: boolean
    /** What each link of a chain adds to the pay. */
    link: number
    onlaunch: (cell: number, blocked: boolean) => void
  }

  let { view, forced, link, onlaunch }: Props = $props()

  const words = $derived(later.arrows)
  /** Milliseconds between arrows that leave by themselves, one after the other. */
  const WAVE = 45
  const MOST_WAVE = 600
  /** Arrows get going softly, and are twice as fast in the end. */
  const pull = (t: number) => (2 * t + t * t) / 3

  const count = $derived(view.arrows.length)
  let cursor = $state(0)
  /** The one arrow that Tab reaches. Arrow keys move from there. */
  const current = $derived.by(() => {
    const at = Math.min(cursor, count - 1)
    return view.arrows[at]?.gone ? closest(at, view) : at
  })
  /** How long each arrow waits before it leaves. */
  let delays = new Map<number, number>()
  /** What the last launch was worth to the chain, and where. */
  let praise = $state.raw<{ number: number; pay: number; left: number; top: number }>()
  let last: ArrowsView | undefined

  // Before the page is updated, so that arrows know when to leave.
  $effect.pre(() => {
    const next = view
    untrack(() => {
      const before = last?.number === next.number ? last : undefined
      last = next
      if (!before) return
      const left = next.arrows.flatMap(({ gone }, at) =>
        gone && !before.arrows[at]!.gone ? [at] : [],
      )
      if (left.length === 0) return
      const wait = Math.min(WAVE, MOST_WAVE / left.length)
      delays = new Map(left.map((at, order) => [at, order * wait]))
      const [first] = left
      const partner = next.arrows[first!]!.tied
      if (partner !== null) delays.set(partner, 0)
      if (next.chain > 1) {
        const head = next.arrows[first!]!.cells[0]!
        praise = {
          number: (praise?.number ?? 0) + 1,
          pay: 1 + (next.chain - 1) * link,
          left: ((head % next.width) + 0.5) / next.width,
          top: (Math.floor(head / next.width) + 0.5) / next.height,
        }
      }
    })
  })

  const far = (arrow: ArrowView) => toEdge(arrow, view) + arrow.cells.length + 1

  function leave(_: Element, at: number) {
    const way = far(view.arrows[at]!)
    const delay = delays.get(at) ?? 0
    if (prefersReducedMotion.current) {
      return { delay, duration: 160, css: (t: number) => `opacity: ${t}` }
    }
    return {
      delay,
      duration: 200 + 28 * way,
      easing: pull,
      css: (t: number) => `--away: ${(1 - t) * way}`,
    }
  }

  /** An arrow on its way out is no longer of any use to anybody. */
  function retire({ currentTarget }: { currentTarget: Element }) {
    currentTarget.setAttribute('aria-hidden', 'true')
    currentTarget.setAttribute('tabindex', '-1')
  }

  let svg: SVGSVGElement
  const shape = (at: number) => svg.querySelector<SVGElement>(`[data-arrow="${at}"]`)

  function launch(at: number) {
    const arrow = view.arrows[at]!
    if (arrow.gone) return
    cursor = at
    const blocked = forced ? undefined : obstacle(at, view)
    if (blocked) bounce(at, blocked)
    onlaunch(arrow.cells[0]!, blocked !== undefined)
  }

  /** Shows what is in the way, by running into it. */
  function bounce(at: number, { arrow, free }: { arrow: number; free: number }) {
    shape(arrow)?.animate([{ color: 'var(--danger)' }, { color: 'var(--danger)' }, {}], 420)
    if (prefersReducedMotion.current) return
    const reach = `${free + 0.3}`
    shape(at)?.animate(
      [
        { '--away': '0', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
        { '--away': reach, offset: 0.4, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
        { '--away': '0' },
      ],
      240 + 25 * free,
    )
  }

  function arrowAt(event: Event): number | undefined {
    const found = (event.target as Element).closest<SVGElement>('[data-arrow]')
    return found ? Number(found.dataset.arrow) : undefined
  }

  function onclick(event: MouseEvent) {
    const at = arrowAt(event)
    if (at !== undefined) launch(at)
  }

  function focus(at: number) {
    cursor = at
    shape(at)?.focus()
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const direction = event.key.startsWith('Arrow') && directions[event.key.toLowerCase()]
    if (direction) {
      event.preventDefault()
      focus(nextTo(arrowAt(event) ?? current, direction, view))
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      launch(arrowAt(event) ?? current)
    }
  }

  // Whoever plays with the keyboard goes on from the arrow next to the last one.
  $effect(() => {
    const at = current
    const focused = document.activeElement
    if (untrack(() => cursor) !== at && focused && svg.contains(focused)) focus(at)
  })

  function describe(arrow: ArrowView): string {
    const head = arrow.cells[0]!
    const notes = [
      arrow.free && words.free,
      arrow.link && words.link,
      arrow.tied !== null && words.tied,
    ]
    const [row, column] = [Math.floor(head / view.width) + 1, (head % view.width) + 1]
    const known = notes.filter((note) => typeof note === 'string')
    return words.arrow(words.headings[arrow.heading], row, column, known)
  }

  /** Each pair once, from tail to tail. */
  const ties = $derived(
    view.arrows.flatMap(({ cells, tied, gone }, at) => {
      if (gone || tied === null || tied < at) return []
      const ends = [cells.at(-1)!, view.arrows[tied]!.cells.at(-1)!]
      const [from, to] = ends.map(
        (cell) => `${(cell % view.width) + 0.5} ${Math.floor(cell / view.width) + 0.5}`,
      )
      return [`M${from}L${to}`]
    }),
  )
</script>

<div class="fit" style:--columns={view.width} style:--rows={view.height}>
  <div class="board">
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg
      bind:this={svg}
      data-lattice
      viewBox="0 0 {view.width} {view.height}"
      role="group"
      aria-label={words.board(view.width, view.height)}
      class={{ traced: view.arrows.some(({ free }) => free !== null) }}
      {onclick}
      {onkeydown}
    >
      <path
        class="dots"
        d={Array.from({ length: view.height }, (_, row) => `M0.5 ${row + 0.5}h${view.width}`).join(
          '',
        )}
      />
      {#key view.number}
        {#each view.arrows as arrow, at (at)}
          {#if !arrow.gone}
            <g
              role="button"
              tabindex={at === current ? 0 : -1}
              aria-label={describe(arrow)}
              data-arrow={at}
              class={{ free: arrow.free, link: arrow.link }}
              out:leave={at}
              onoutrostart={retire}
            >
              <path class="halo" d={wayOf(arrow, view.width)} />
              <Arrow {arrow} width={view.width} beyond={2 * far(arrow)} />
            </g>
          {/if}
        {/each}
      {/key}
      {#each ties as tie (tie)}<path class="tie" d={tie} />{/each}
    </svg>
    {#if praise && !view.done}
      {#key praise.number}
        <strong class="praise" style:left="{100 * praise.left}%" style:top="{100 * praise.top}%">
          ×{times(praise.pay)}
        </strong>
      {/key}
    {/if}
  </div>
</div>

<style>
  @property --away {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }

  .fit {
    container-type: inline-size;
    width: 100%;
  }

  .board {
    --cell: max(
      18px,
      round(
        down,
        min(
          (100cqi - 2 * var(--frame-width)) / var(--columns),
          max((100dvh - var(--around-board, 12rem)) / var(--rows), 30px),
          4.4rem
        ),
        1px
      )
    );

    position: relative;
    width: max-content;
    margin-inline: auto;
    border: var(--frame-width) solid var(--outline);
    background: var(--surface);
  }

  svg {
    display: block;
    width: calc(var(--columns) * var(--cell));
    height: calc(var(--rows) * var(--cell));
    /* Arrows leave below the frame. */
    overflow: hidden;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  .dots {
    fill: none;
    stroke: var(--line);
    stroke-dasharray: 0 1;
    stroke-linecap: round;
    stroke-width: 0.12;
  }

  g {
    outline: none;
    color: var(--text);
    cursor: pointer;
    transition: color 160ms ease;
  }

  /* Once the page tells which ones are free, the others step back. */
  .traced g {
    color: var(--text-soft);
  }

  .traced .free,
  .link {
    color: var(--accent);
  }

  /* As wide as its cells, so that it is easy to hit. */
  g:global([aria-hidden]) {
    pointer-events: none;
  }

  .halo {
    fill: none;
    stroke: var(--accent);
    stroke-linecap: square;
    stroke-linejoin: round;
    stroke-width: 0.86;
    opacity: 0;
    pointer-events: stroke;
    transition: opacity 160ms ease;
  }

  .link .halo {
    opacity: 0.22;
  }

  g:focus-visible .halo {
    stroke: var(--text);
    opacity: 0.35;
  }

  .tie {
    fill: none;
    stroke: var(--text-soft);
    stroke-dasharray: 0.12 0.2;
    stroke-linecap: round;
    stroke-width: 0.09;
    pointer-events: none;
  }

  .praise {
    position: absolute;
    translate: -50% -50%;
    padding: 0.05rem 0.5rem;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
    font: 700 1.1rem/1.4 var(--font-display);
    pointer-events: none;
    animation: praise 750ms cubic-bezier(0.23, 1, 0.32, 1) both;
  }

  @keyframes praise {
    from {
      scale: 0.8;
      opacity: 0;
    }

    25%,
    60% {
      scale: 1;
      opacity: 1;
    }

    to {
      translate: -50% -90%;
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .praise {
      animation-name: show;
    }

    @keyframes show {
      from,
      to {
        opacity: 0;
      }

      25%,
      60% {
        opacity: 1;
      }
    }
  }

  @media (hover: hover) and (pointer: fine) {
    g:hover .halo {
      opacity: 0.16;
    }

    .link:hover .halo {
      opacity: 0.34;
    }
  }
</style>
