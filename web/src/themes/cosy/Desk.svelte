<script lang="ts">
  import { text } from '../../text'
  import { settle } from '../../ui/settle'
  import type { DeskProps } from '../types'

  /** The board and all that belongs to it, each on a sheet of its own. */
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
</script>

<section aria-labelledby={id}>
  <div class="middle">
    <div class={['sheet', 'board', game]}>
      <div class="top">
        <h2 {id}>{name} <small>{place}</small></h2>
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
      {@render board()}
    </div>
    <div class={['sheet', 'bots', { plugged }]}>{@render bots()}</div>
  </div>
  <div class="side">
    <div class="sheet controls">{@render controls()}</div>
    <div class="sheet notes">{@render notes()}</div>
  </div>
  <div class="sheet shop">{@render shop()}</div>
</section>

<style>
  section {
    --around-board: 23rem;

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

  .sheet {
    min-width: 0;
    padding: 1rem;
  }

  .board {
    position: relative;
    padding: 0.8rem 1.25rem 1.5rem;
  }

  .top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0 0.75rem;
    margin-bottom: 1rem;
  }

  h2 {
    font-size: 1.5rem;
    font-weight: 600;
  }

  small {
    margin-left: 0.3rem;
    color: var(--text-soft);
    font: 700 0.95rem/1.3 var(--font-body);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .help {
    position: relative;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--up);
    box-shadow: var(--up-shadow);
    font-weight: 800;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }

  .help:active {
    box-shadow: var(--down-shadow);
  }

  .help::after {
    position: absolute;
    inset: -0.4rem;
    content: '';
  }

  /* Always on its own line, or the board would move when the text changes. */
  .top p {
    grid-column: 1 / -1;
    max-width: none;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .bad {
    color: var(--danger);
  }

  .plugged {
    --current: var(--snake-accent);
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.75rem;
  }

  /* A sheet only for what is there: the first board has none of this yet. */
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
      padding: 0.6rem 0.75rem 1rem;
    }
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 20rem;

      grid-template: 'middle shop' auto 'side shop' 1fr / minmax(0, 1fr) 20.5rem;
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
      --around-board: 19rem;

      grid-template: 'side middle shop' auto / 17.5rem minmax(0, 1fr) 21.5rem;
    }
  }
</style>
