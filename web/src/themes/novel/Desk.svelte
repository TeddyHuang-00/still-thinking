<script lang="ts">
  import { games, guests } from '../../engine/games'
  import { text } from '../../text'
  import { tale } from '../../text/tale'
  import { settle } from '../../ui/settle'
  import type { DeskProps } from '../types'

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

<!-- Every game is a chapter. -->
<section aria-labelledby={id}>
  <div class="middle">
    <div class="sheet play">
      <div class="title">
        <small>{tale.chapter([...games, ...guests].indexOf(game) + 1)}</small>
        <h2 {id}>{name}</h2>
        <span class="place">{place}</span>
        <button
          type="button"
          aria-label={text.howTo.open}
          title={text.howTo.open}
          onclick={onlearn}
        >
          ?
        </button>
      </div>
      <p role="status" class={{ bad }} {@attach settle}>{status}</p>
      <div class={['board', game]}>{@render board()}</div>
      <div class="controls">{@render controls()}</div>
    </div>
    <div class="sheet notes">{@render notes()}</div>
    <div class={['sheet', 'bots', { plugged }]}>{@render bots()}</div>
  </div>
  <div class="sheet shop">{@render shop()}</div>
</section>

<style>
  section {
    --around-board: 22rem;

    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--gap);
  }

  .middle {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--gap);
    min-width: 0;
  }

  .middle > :global(*) {
    min-width: 0;
  }

  .sheet {
    min-width: 0;
    padding: 1.35rem 1.6rem 1.5rem;
  }

  .title {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 0.7rem;
  }

  small {
    color: var(--gold-ink);
    font: italic 600 1.2rem/1.2 var(--font-display);
    white-space: nowrap;
  }

  small:is(:lang(zh), :lang(ja), :lang(ko)) {
    font-style: normal;
    font-size: 1rem;
  }

  h2 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .place {
    margin-left: auto;
    color: var(--text-soft);
    font-size: 0.9rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .title button {
    position: relative;
    display: grid;
    align-self: center;
    place-items: center;
    width: 1.7rem;
    height: 1.7rem;
    padding: 0;
    border: 1px solid var(--gold);
    border-radius: 50%;
    background: none;
    color: var(--text);
    font: 700 1.1rem/1 var(--font-display);
    cursor: pointer;
    touch-action: manipulation;
  }

  .title button::after {
    position: absolute;
    inset: -0.55rem;
    content: '';
  }

  /* Always on its own line, or the board would move when the text changes. */
  .play > p {
    max-width: none;
    margin: 0.35rem 0 1rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .bad {
    color: var(--danger);
  }

  .board {
    position: relative;
    min-width: 0;
  }

  .controls {
    min-width: 0;
    margin-top: 1.5rem;
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.75rem;
  }

  .plugged {
    --current: var(--snake-accent);
  }

  /* Only what is there: the first board has none of this yet. */
  .notes:not(:has(:global(:is(button, li)))),
  .bots:not(:has(:global(:is(canvas, button, p)))),
  .shop:not(:has(:global(:is(button, section)))) {
    display: none;
  }

  @media (max-width: 47.99rem) {
    .middle {
      display: contents;
    }

    .sheet {
      padding: 1.1rem 1.05rem 1.25rem;
    }

    .shop {
      order: 1;
    }

    .bots {
      order: 2;
    }

    .place {
      font-size: 0.8rem;
    }

    h2 {
      font-size: 1.5rem;
    }

    small {
      font-size: 1.05rem;
    }

    .play > p {
      margin: 0.2rem 0 0.8rem;
    }

    .controls {
      margin-top: 1.1rem;
    }
  }

  @media (min-width: 48rem) {
    section {
      grid-template-columns: minmax(0, 1fr) 20.5rem;
    }

    section:not(:has(.shop :global(:is(button, section)))) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (min-width: 72rem) and (max-width: 89.99rem) {
    section {
      grid-template-columns: minmax(0, 1fr) 19rem;
    }
  }

  @media (min-width: 72rem) and (min-height: 54rem) {
    section {
      --around-board: 31rem;
    }
  }
</style>
