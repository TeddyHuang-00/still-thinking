<script lang="ts">
  import { text } from '../../text'
  import { settle } from '../../ui/settle'
  import { appearance } from '../appearance.svelte'
  import type { DeskProps } from '../types'
  import { photo } from './photos'

  /** The board is a print with a wide edge to write on, and all else lies around it. */
  let {
    game,
    id,
    name,
    number,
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

  /** Every board is taken somewhere else. */
  const picture = $derived(photo(number, String(appearance.option('style'))))

  /** What the camera burns into a corner. */
  const today = new Date()
  const date = [today.getFullYear() % 100, today.getMonth() + 1, today.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join(' ')
</script>

<section aria-labelledby={id} style:--photo="url('{picture}')">
  <div class="middle">
    <div class={['sheet', 'board', game]}>
      <div class="caption">
        <h2 {id}>{name} <small>{place}</small></h2>
        <span class="date" aria-hidden="true">’{date}</span>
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
      <div class="print">{@render board()}</div>
    </div>
    <div class={['bots', { plugged }]}>{@render bots()}</div>
  </div>
  <div class="side">
    <div class="controls">{@render controls()}</div>
    <div class="notes">{@render notes()}</div>
  </div>
  <div class="shop">{@render shop()}</div>
</section>

<style>
  section {
    --around-board: 25rem;

    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--gap);
  }

  .middle,
  .side {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--gap);
    min-width: 0;
  }

  .controls,
  .notes,
  .shop,
  .bots {
    min-width: 0;
  }

  .board {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    min-width: 0;
    padding: 1.1rem 1.1rem 0.9rem;
  }

  .print {
    position: relative;
  }

  /* Written below the print, but read first. */
  .caption {
    display: grid;
    order: 1;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 0 0.9rem;
  }

  h2 {
    font: 400 1.85rem/1.1 var(--pen);
    letter-spacing: 0;
    text-transform: none;
  }

  small {
    margin-left: 0.15em;
    color: var(--text-soft);
    font-size: 0.82em;
    font-weight: 400;
    white-space: nowrap;
  }

  .date {
    color: var(--date-print);
    font: 900 1.05rem/1 var(--date);
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  .help {
    position: relative;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1.5px solid var(--text-soft);
    border-radius: 50%;
    background: none;
    color: var(--text-soft);
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }

  .help::after {
    position: absolute;
    inset: -0.4rem;
    content: '';
  }

  @media (hover: hover) and (pointer: fine) {
    .help:hover {
      border-color: var(--text);
      color: var(--text);
    }
  }

  /* Always on its own line, or everything below would move when the text changes. */
  .caption p {
    grid-column: 1 / -1;
    max-width: none;
    font-size: 1.05rem;
    font-variant-numeric: tabular-nums;
  }

  .bad {
    color: var(--danger);
  }

  .plugged {
    --current: var(--current-print);
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.9rem;
  }

  /* The first board has none of this yet, so there should be no gaps. */
  .notes:not(:has(:global(:is(button, li)))),
  .bots:not(:has(:global(:is(canvas, button, p)))),
  .shop:not(:has(:global(:is(button, section)))) {
    display: none;
  }

  /* What is sold comes before the helpers. */
  @media (max-width: 47.99rem) {
    .middle {
      display: contents;
    }

    .side {
      order: 1;
    }

    .shop {
      order: 2;
    }

    .bots {
      order: 3;
    }

    .board {
      gap: 0.5rem;
      padding: 0.6rem 0.6rem 0.7rem;
    }

    h2 {
      font-size: 1.6rem;
    }
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 21rem;

      grid-template: 'middle shop' auto 'side shop' 1fr / minmax(0, 1fr) 20.5rem;
      column-gap: 1.8rem;
    }

    .middle {
      grid-area: middle;
    }

    .side {
      grid-area: side;
    }

    .shop {
      grid-area: shop;
    }
  }

  @media (min-width: 72rem) {
    section {
      --around-board: 20rem;

      grid-template: 'side middle shop' auto / 17rem minmax(0, 1fr) 22rem;
    }

    /* As wide as its picture, like any print */
    .board {
      width: fit-content;
      min-width: min(100%, 31rem);
      max-width: 100%;
      justify-self: center;
    }

    /* Whatever is written on it, and in whatever font */
    .caption {
      contain: inline-size;
    }
  }
</style>
