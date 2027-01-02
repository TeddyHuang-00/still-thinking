<script lang="ts">
  import { tick } from 'svelte'
  import { engine } from '../../engine/client.svelte'
  import { games, guests, isGame } from '../../engine/games'
  import { text } from '../../text'
  import { menuWords } from '../../text/menu'
  import { settle } from '../../ui/settle'
  import { appearance } from '../appearance.svelte'
  import type { DeskProps } from '../types'
  import Curve from './Curve.svelte'

  /** A board is a figure with a caption, and the shop is a table. */
  let {
    game,
    id,
    name,
    place,
    status,
    bad,
    plugged,
    onlearn,
    board,
    controls,
    notes,
    bots,
    shop,
  }: DeskProps = $props()

  const words = $derived(menuWords.looks.research.panes)
  /** As in the navigation, where only the open games count. */
  const number = $derived(
    [...games, ...guests].filter((each) => engine.isOpen(each)).indexOf(game) + 1,
  )

  /** Before that, there is nothing to see. */
  const earning = $derived(isGame(game) && (engine.crews?.boards[game]?.length ?? 0) > 0)

  /** Where the board is within its figure, for what is written around it. */
  function measured(figure: HTMLElement) {
    if (game !== 'mines' && game !== 'snake') return
    const board = figure.querySelector('.grid, .court')
    if (!board) return
    const align = () => {
      if (!board.isConnected) return
      const outer = figure.getBoundingClientRect()
      const inner = board.getBoundingClientRect()
      figure.style.setProperty('--board-left', `${inner.left - outer.left}px`)
      figure.style.setProperty('--board-top', `${inner.top - outer.top}px`)
      figure.style.setProperty('--board-width', `${inner.width}px`)
      figure.style.setProperty('--board-height', `${inner.height}px`)
    }
    // Place the scale and axes after the board fits, before the first paint.
    tick().then(align)
    const observer = new ResizeObserver(align)
    observer.observe(figure)
    observer.observe(board)
    return () => observer.disconnect()
  }
</script>

<section class="desk-{game}" style:--number="'{number}'" aria-labelledby={id}>
  <div class="middle">
    <div class="caption">
      <h2 {id}>
        <span class="lead">{words.figure} {number}a{words.lead}</span><b>{name}</b><small>
          {place}
        </small>
      </h2>
      <button
        type="button"
        class="help"
        aria-label={text.howTo.open}
        title={text.howTo.open}
        onclick={onlearn}
      >
        ?
      </button>
      <p role="status" class={{ bad }} {@attach settle}>{status}</p>
    </div>
    <div class={['board', game]} {@attach measured}>
      {@render board()}
      {#if game === 'mines'}
        <div class="bar" aria-hidden="true">
          {#each { length: 7 }, near (near)}<i style:bottom="{(100 * near) / 6}%">{near}</i>{/each}
        </div>
      {:else if game === 'snake'}
        <i class="axis across" aria-hidden="true">θ<sub>1</sub></i>
        <i class="axis down" aria-hidden="true">θ<sub>2</sub></i>
      {/if}
    </div>
    <div class={['bots', { plugged }]}>{@render bots()}</div>
  </div>
  <div class="controls">
    <h3 class="heading">{words.controls}</h3>
    {@render controls()}
  </div>
  {#if isGame(game) && earning && appearance.option('curve')}
    <div class="curve"><Curve {game} label="{words.figure} {number}b{words.lead}" /></div>
  {/if}
  <div class="notes">{@render notes()}</div>
  <div class="shop">
    <p class="title">{words.table} {number}{words.lead}{words.shop}</p>
    {@render shop()}
  </div>
</section>

<style>
  section {
    --around-board: 22rem;

    display: grid;
    gap: 0.9rem;
    padding-top: 0.6rem;
  }

  section > div,
  .middle > div {
    min-width: 0;
  }

  .middle {
    display: contents;
  }

  .board {
    position: relative;
    order: -1;
  }

  /* Below its figure, but read first. */
  .caption {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 0.75rem;
    width: 100%;
    max-width: 38rem;
    justify-self: center;
  }

  h2 {
    align-self: center;
    font: 400 1.05rem/1.4 var(--font-body);
    text-wrap: wrap;
  }

  small {
    margin-left: 0.5em;
    font-size: 1em;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  .help {
    position: relative;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 1px solid var(--outline);
    border-radius: 50%;
    background: none;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }

  .help::after {
    position: absolute;
    inset: -0.6rem;
    content: '';
  }

  /* Always on its own line, or the board would move when the text changes. */
  .caption p {
    grid-column: 1 / -1;
    max-width: none;
    font-variant-numeric: tabular-nums;
  }

  .bad {
    color: var(--danger);
  }

  .shop {
    container-type: inline-size;
  }

  .title {
    margin-bottom: 0.5rem;
    text-align: center;
  }

  .bots {
    order: 2;
    display: grid;
    align-content: start;
    justify-self: center;
    gap: 0.6rem;
    width: 100%;
    max-width: 38rem;
  }

  .curve {
    order: 3;
  }

  .plugged {
    --current: var(--snake-accent);
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.75rem;
  }

  .notes:empty,
  .bots:empty {
    display: none;
  }

  /* Nothing on sale yet, so there is no table either. */
  .shop:not(:has(section)) {
    display: none;
  }

  .heading {
    display: none;
  }

  /* The colours of the numbers, from none up to six. The few above that are as bright. */
  .bar {
    position: absolute;
    top: var(--board-top);
    left: calc(var(--board-left) + var(--board-width) + 0.9rem);
    display: none;
    width: 0.85rem;
    height: var(--board-height);
    border: 1px solid var(--outline);
    background: linear-gradient(
      to top,
      var(--heat-0),
      var(--heat-1),
      var(--heat-2),
      var(--heat-3),
      var(--heat-4),
      var(--heat-5),
      var(--heat-6)
    );
  }

  .bar i {
    position: absolute;
    left: 100%;
    padding-left: 0.55rem;
    font: 400 0.85rem/1 var(--font-body);
    translate: 0 50%;
  }

  .bar i::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 0.3rem;
    border-top: 1px solid var(--outline);
    content: '';
  }

  .axis {
    position: absolute;
    display: none;
    font: italic 400 1.15rem/1 var(--font-body);
  }

  .axis sub {
    font-size: 0.65em;
    font-style: normal;
  }

  .across {
    top: calc(var(--board-top) + var(--board-height) + 0.4rem);
    left: calc(var(--board-left) + var(--board-width) / 2);
    translate: -50% 0;
  }

  .down {
    top: calc(var(--board-top) + var(--board-height) / 2);
    left: calc(var(--board-left) - 0.6rem);
    translate: -100% -50%;
  }

  @media (hover: hover) and (pointer: fine) {
    .help:hover {
      background: color-mix(in srgb, var(--text) 9%, transparent);
    }
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 18rem;

      grid-template:
        'board shop' auto
        'caption shop' auto
        'controls shop' auto
        'notes shop' auto
        'bots shop' auto
        'curve shop' 1fr
        / minmax(0, 1fr) 20rem;
      column-gap: 2rem;
    }

    .caption {
      grid-area: caption;
    }

    .board {
      grid-area: board;
    }

    .board.mines {
      padding-inline: 2.4rem;
    }

    .board.snake {
      padding: 0 2.4rem 1.6rem;
    }

    :is(.bar, .axis) {
      display: block;
    }

    .controls {
      grid-area: controls;
    }

    .notes {
      grid-area: notes;
    }

    .bots {
      grid-area: bots;
    }

    .curve {
      grid-area: curve;
    }

    .shop {
      grid-area: shop;
    }
  }

  @media (min-width: 72rem) {
    section {
      --around-board: 17.5rem;

      grid-template:
        'controls middle shop' auto
        'curve middle shop' auto
        'notes middle shop' 1fr
        / 18rem minmax(0, 1fr) 21rem;
      gap: 1.25rem 2rem;
      padding-top: 0.9rem;
    }

    .middle {
      display: grid;
      grid-area: middle;
      grid-template: 'board' auto 'caption' auto 'bots' auto / minmax(0, 1fr);
      align-content: start;
      gap: 0.75rem;
    }

    .heading {
      display: block;
      margin-bottom: 0.4rem;
    }

    .bots {
      margin-top: 0.75rem;
    }
  }

  @media (min-width: 84rem) {
    section {
      grid-template-columns: 20rem minmax(0, 1fr) 23.5rem;
    }
  }
</style>
