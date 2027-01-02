<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { ClassValue } from 'svelte/elements'
  import { on } from 'svelte/events'
  import { engine } from '../../engine/client.svelte'
  import { folders } from '../../shell/folders'
  import Rulers from '../../shell/Rulers.svelte'
  import { text } from '../../text'
  import type { DeskProps } from '../types'
  import Fold from './Fold.svelte'
  import Glyph from './Glyph.svelte'
  import { views } from './views.svelte'

  /** The board is what is being written. All that belongs to it lies in panes beside it. */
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
    company,
  }: DeskProps = $props()

  type Pane = 'controls' | 'agents' | 'notes' | 'shop'

  /** Lines can be marked for the program to stop there, as everywhere. */
  const stops = (surface: HTMLElement) =>
    on(surface, 'click', ({ target }) => {
      const line = (target as Element).closest('i.row')
      if (line?.toggleAttribute('data-stop')) engine.achieve('heisenbug')
    })
</script>

{#snippet pane(view: Pane, content: Snippet, more?: ClassValue, title?: string)}
  <div class={['pane', view, more, { folded: !views.isOpen(view) }]}>
    <Fold {view} inIslands={view === 'shop' ? 'plugins' : view} {title} />
    <div class="in">{@render content()}</div>
  </div>
{/snippet}

<section aria-labelledby={id}>
  <div class="crumbs">
    <span aria-hidden="true">~<Glyph name="chevron" />{folders[game]}<Glyph name="chevron" /></span>
    <h2 {id}>{name} <small>{place}</small></h2>
  </div>
  <button
    type="button"
    class="help"
    aria-label={text.howTo.open}
    title={text.howTo.open}
    onclick={onlearn}
  >
    <Glyph name="help" />
  </button>
  <div class="pane board">
    <p role="status" class={['lens', { bad }]}>{status}</p>
    <div class="code" aria-hidden="true">
      <span class="run"><Glyph name="run" /></span>
      <span>
        <b>const</b> board = <b>await</b> <u>open</u>(<s>'{folders[game]}/{place}'</s>)
      </span>
    </div>
    <div class="surface" {@attach stops}><Rulers {game}>{@render board()}</Rulers></div>
  </div>
  <div class="aux">
    {@render pane('controls', controls)}
    {@render pane('agents', bots, { plugged, titled: company }, company)}
    {@render pane('notes', notes)}
  </div>
  {@render pane('shop', shop)}
</section>

<style>
  section {
    --around-board: 25rem;

    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--gap);
    min-width: 0;
  }

  .aux {
    display: contents;
  }

  .pane {
    position: relative;
    min-width: 0;
  }

  /* Nothing to see yet, but what is said there will be heard. */
  .pane:has(> .in):not(:has(> .in > :not(:empty))) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .notes {
    order: 1;
  }

  .shop {
    order: 2;
  }

  .agents {
    order: 3;
  }

  .plugged {
    --current: var(--snake-accent);
  }

  .surface :global(i.row) {
    border-radius: 50%;
    pointer-events: auto;
    cursor: default;
  }

  /* As much as a finger needs. */
  .surface :global(i.row)::after {
    position: absolute;
    inset: -0.6rem -0.2rem -0.6rem -0.4rem;
    content: '';
  }

  .surface :global(i.row)::before {
    position: absolute;
    top: 50%;
    right: 0;
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
    background: var(--danger);
    opacity: 0;
    translate: 0 -50%;
    content: '';
  }

  .surface :global(i.row[data-stop]) {
    color: transparent;
  }

  .surface :global(i.row[data-stop])::before {
    opacity: 1;
  }

  @media (hover: hover) and (pointer: fine) {
    .surface :global(i.row:not([data-stop]):hover) {
      color: transparent;
    }

    .surface :global(i.row:not([data-stop]):hover)::before {
      opacity: 0.4;
    }
  }

  .in {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 0.75rem;
    padding: 0.1rem 0.8rem 0.9rem;
  }

  .folded > .in {
    display: none;
  }

  /* What has nothing to say takes no place either. */
  .in > :global(:empty) {
    position: absolute;
  }

  .crumbs {
    display: flex;
    align-items: center;
    gap: 0.2rem;
    min-width: 0;
    padding: 0 2.4rem 0 0.4rem;
    color: var(--text-soft);
  }

  .crumbs span {
    display: none;
  }

  .crumbs :global(svg) {
    width: calc(14 * var(--px));
    height: calc(14 * var(--px));
    rotate: -90deg;
  }

  .crumbs h2 {
    overflow: hidden;
    font: 600 1rem/1.5 var(--font-body);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: var(--text-soft);
    font-size: 1em;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  .help {
    position: absolute;
    z-index: 1;
    top: -0.4rem;
    right: 0;
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.3rem;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: none;
    color: var(--text-soft);
    cursor: pointer;
    touch-action: manipulation;
  }

  .help :global(svg) {
    width: 1.15rem;
    height: 1.15rem;
  }

  .board {
    padding: 0.5rem 0.6rem 0.8rem;
  }

  /* Always on its own line, or the board would move when the text changes. */
  .lens {
    min-height: 1.5em;
    max-width: none;
    overflow: hidden;
    color: var(--text-soft);
    font-variant-numeric: tabular-nums;
    text-overflow: ellipsis;
  }

  .bad {
    color: var(--danger);
  }

  .code {
    display: flex;
    gap: 0.5rem;
    overflow: hidden;
    font: 400 0.875rem/1.6 var(--mono);
    white-space: nowrap;
  }

  .run {
    display: none;
  }

  .code > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  b {
    color: var(--keyword);
    font-weight: 400;
  }

  u {
    color: var(--function);
    text-decoration: none;
  }

  s {
    color: var(--string);
    text-decoration: none;
  }

  .surface {
    position: relative;
  }

  .surface :global(i:is(.row, .column)) {
    font-family: var(--mono);
    font-weight: 400;
  }

  @media (hover: hover) and (pointer: fine) {
    .help:hover {
      background: var(--hover);
      color: var(--text);
    }
  }

  @media (min-width: 48rem) and (max-width: 71.99rem) {
    section {
      --around-board: 21rem;

      grid-template:
        'crumbs crumbs' auto
        'board shop' auto
        'controls shop' auto
        'notes shop' auto
        'agents shop' 1fr
        / minmax(0, 1fr) 20rem;
    }

    .crumbs {
      grid-area: crumbs;
    }

    .board {
      grid-area: board;
    }

    .controls {
      grid-area: controls;
    }

    .notes {
      grid-area: notes;
    }

    .agents {
      grid-area: agents;
    }

    .shop {
      grid-area: shop;
    }
  }

  /* Its parts lie directly on the bench. */
  @media (min-width: 72rem) {
    section {
      --around-board: calc(var(--around) + var(--panel));

      display: contents;
    }

    .crumbs {
      grid-area: crumbs;
      margin-inline: var(--between);
      padding: 0 calc(14 * var(--px));
      font-size: var(--small);
    }

    .crumbs span {
      display: flex;
      flex: none;
      align-items: center;
      gap: calc(2 * var(--px));
    }

    .crumbs h2 {
      font-size: inherit;
      font-weight: 400;
    }

    .help {
      position: static;
      grid-area: tabs;
      place-self: center end;
      width: calc(26 * var(--px));
      height: calc(26 * var(--px));
      margin-right: calc(var(--between) + 6 * var(--px));
    }

    .help :global(svg) {
      width: calc(16 * var(--px));
      height: calc(16 * var(--px));
    }

    .board {
      --gutter: calc(52 * var(--px));

      grid-area: body;
      height: 100%;
      margin-inline: var(--between);
      padding: calc(4 * var(--px)) calc(16 * var(--px)) calc(12 * var(--px)) 0;
      overflow: hidden auto;
      scrollbar-width: thin;
    }

    .lens {
      min-height: calc(20 * var(--px));
      padding-left: var(--gutter);
      font-size: var(--small);
      line-height: calc(20 * var(--px));
      white-space: nowrap;
    }

    .code {
      gap: 0;
      font-size: calc(13 * var(--px));
      line-height: calc(20 * var(--px));
    }

    .run {
      display: grid;
      flex: none;
      place-items: center end;
      width: var(--gutter);
      padding-right: calc(16 * var(--px));
      color: var(--mines-accent);
    }

    .run :global(svg) {
      width: calc(14 * var(--px));
      height: calc(14 * var(--px));
    }

    .surface {
      padding-left: var(--gutter);
    }

    .surface > :global(.rulers) {
      padding-inline: 0;
    }

    /* Lines are numbered in the margin, however far to the side the board is. */
    .surface :global(i.row) {
      left: calc(-1 * var(--gutter)) !important;
      width: calc(var(--gutter) - 16 * var(--px));
      margin: 0;
      font-size: calc(13 * var(--px));
    }

    /* In the middle of the board, which isn't in the middle here. */
    .surface :global(.rulers > :is(.stamp, .gain)) {
      right: auto;
      left: var(--board-start);
      width: var(--board-width, 100%);
    }

    .aux .in :global(section > :is(h3, h3 + p)) {
      justify-self: start;
      text-align: start;
    }

    .aux {
      display: block;
      grid-area: 2 / 4 / 6 / 5;
      /* Within the border of the pane that lies below. */
      margin: 1px calc(var(--between) + 1px) 1px 1px;
      border-radius: calc(var(--corner) - 1px);
      overflow: hidden auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
    }

    .aux .pane + .pane {
      border-top: 1px solid var(--line);
    }

    .shop {
      grid-area: 2 / 2 / 6 / 3;
      margin: var(--explorer) 1px 1px;
      border-radius: 0 0 calc(var(--corner) - 1px) calc(var(--corner) - 1px);
      border-top: 1px solid var(--line);
      overflow: hidden auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
    }

    /* The way to fold it away stays while the list is scrolled. */
    .shop > :global(.fold) {
      position: sticky;
      z-index: 1;
      top: 0;
      background: var(--background);
    }

    :global([data-style='islands']) .shop > :global(.fold) {
      background: var(--surface);
    }

    .in {
      padding: calc(2 * var(--px)) calc(14 * var(--px)) calc(14 * var(--px));
    }

    .shop > .in {
      padding-inline: calc(12 * var(--px)) calc(10 * var(--px));
    }

    /* In the other family, the path belongs to the bar at the bottom. */
    :global([data-style='islands']) .crumbs {
      grid-area: stock;
      place-self: center start;
      max-width: calc(262 * var(--px));
      margin: 0;
    }
  }

  :global([data-numbers='off']) .surface :global(i.row) {
    visibility: hidden;
  }
</style>
