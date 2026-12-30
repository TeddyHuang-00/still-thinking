<script lang="ts">
  import { text } from '../../text'
  import { studio } from '../../text/studio'
  import { settle } from '../../ui/settle'
  import type { DeskProps } from '../types'
  import Window from './Window.svelte'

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
    found,
  }: DeskProps = $props()
</script>

<section aria-labelledby={id}>
  <div class="middle">
    <Window kind="play">
      {#snippet bar()}<h2 {id}>{name}</h2>{/snippet}
      {#snippet more()}
        <span class="place">{place}</span>
        <button
          type="button"
          aria-label={text.howTo.open}
          title={text.howTo.open}
          onclick={onlearn}
        >
          ?
        </button>
      {/snippet}
      <div class={['board', game]}>
        <p role="status" class={{ bad }} {@attach settle}>{status}</p>
        {@render board()}
      </div>
    </Window>
    <!-- The keys that a streamer has at hand -->
    <div class="sheet deck">
      <div class="controls">{@render controls()}</div>
      <div class="notes">{@render notes()}</div>
    </div>
    <div class={['sheet', 'bots', { plugged }]}>{@render bots()}</div>
  </div>
  <div class={['shop', { titled: found }]}>
    <Window kind="gifts" title={found ?? studio.gifts}>
      <div class="goods">{@render shop()}</div>
    </Window>
  </div>
</section>

<style>
  section {
    --around-board: 25rem;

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

  .place {
    margin-right: 0.5rem;
    white-space: nowrap;
  }

  button {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: 1.6rem;
    height: 1.6rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--surface);
    box-shadow: 0 0 0 2px var(--stroke);
    color: var(--text);
    font-weight: 800;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }

  button::after {
    position: absolute;
    inset: -0.55rem;
    content: '';
  }

  .board {
    position: relative;
    min-width: 0;
    padding: 0.7rem 1.25rem 1.6rem;
  }

  /* Always on its own line, or the board would move when the text changes. */
  .board > p {
    max-width: none;
    margin-bottom: 1rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .bad {
    color: var(--danger);
  }

  .deck {
    display: grid;
    align-items: start;
    gap: 1rem 1.4rem;
    padding: 1rem;
    color: var(--text);
    container-type: inline-size;
  }

  .notes {
    display: grid;
    align-content: start;
    gap: 0.75rem;
    min-width: 0;
  }

  .controls {
    min-width: 0;
  }

  .bots {
    padding: 1rem;
  }

  .goods {
    padding: 1rem;
  }

  .plugged {
    --current: var(--snake-accent);
  }

  /* Only what is there: the first board has none of this yet. */
  .notes:not(:has(:global(:is(button, li)))),
  .bots:not(:has(:global(:is(canvas, button, p)))),
  .shop:not(:has(.goods :global(:is(button, section)))) {
    display: none;
  }

  @media (max-width: 47.99rem) {
    .middle {
      display: contents;
    }

    .shop {
      order: 1;
    }

    .bots {
      order: 2;
    }

    .board {
      padding: 0.5rem 0.75rem 1.1rem;
    }

    .board > p {
      margin-bottom: 0.7rem;
    }
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 23rem;

      grid-template-columns: minmax(0, 1fr) 20.5rem;
    }

    section:not(:has(.goods :global(:is(button, section)))) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* Two halves, as soon as each has room for its longest button. */
  @media (min-width: 58rem) {
    .deck:has(.notes :global(:is(button, li))) {
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    }
  }

  @media (min-width: 72rem) {
    section {
      grid-template-columns: minmax(0, 1fr) 19.5rem;
    }
  }
</style>
