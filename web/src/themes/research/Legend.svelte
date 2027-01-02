<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { engine } from '../../engine/client.svelte'
  import { games, madeBy } from '../../engine/games'
  import type { Stock } from '../../engine/protocol'
  import { text } from '../../text'
  import { shapeOf, shrinkNames } from '../../ui/shrink'

  /** Everything in stock, as the legend of all figures. */
  let { known }: { known: (keyof Stock)[] } = $props()

  /** One for each resource, so that nobody depends on the colours. */
  const marks = [
    'M-4 -4h8v8h-8z',
    'M0 -5L5 4H-5z',
    'M-4.4 0a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0',
    'M0 -5.5L5.5 0L0 5.5L-5.5 0z',
    'M0 5L5 -4H-5z',
    'M-1.6 -4.8h3.2v3.2h3.2v3.2h-3.2v3.2h-3.2v-3.2h-3.2v-3.2h3.2z',
    'M0 -5.4L5.2 -1.6L3.2 4.4H-3.2L-5.2 -1.6z',
    'M-5 0L-2.5 -4.4H2.5L5 0L2.5 4.4H-2.5z',
  ]

  /** On a phone, there is no room for a line on both sides of a mark. */
  const phone = new MediaQuery('(max-width: 47.99rem)')
  const many = $derived(phone.current && known.length > 4)
  const stock = $derived(engine.view!.stock)
  const rates = $derived(engine.view!.rates)

  const amounts = $derived(shapeOf(known.map((name) => text.amount(stock[name]))))
  const income = $derived(shapeOf(known.map((name) => text.rate(rates[name]))))
</script>

<dl
  class={{ many: known.length > 4, five: known.length === 5 }}
  style:--count={known.length}
  {@attach shrinkNames([amounts], 'strong', 'strong span')}
  {@attach shrinkNames([income], 'small', 'small span')}
>
  {#each known as name (name)}
    {const game = $derived(madeBy[name])}
    <div style:--accent="var(--{game}-accent)">
      <svg viewBox={many ? '-6 -6 12 12' : '-13 -6 26 12'} aria-hidden="true">
        <path class="line" d="M-13 0H13" /><path d={marks[games.indexOf(game)]} />
      </svg>
      <dt>{text.stock[name]}</dt>
      <dd>
        <strong data-stock={name}><span>{text.amount(stock[name])}</span></strong>
        <small><span>{text.rate(rates[name])}</span></small>
      </dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 10.5rem));
    justify-content: center;
    gap: 0.4rem 0.75rem;
    font-variant-numeric: tabular-nums;
  }

  div {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: 0.4rem;
    line-height: 1.2;
    white-space: nowrap;
  }

  svg {
    width: 1.6rem;
    fill: var(--accent);
  }

  .line {
    stroke: var(--accent);
    stroke-width: 1.6;
  }

  dt {
    overflow: hidden;
    font-size: 0.95rem;
    text-overflow: ellipsis;
  }

  dd {
    display: flex;
    grid-column: 1 / -1;
    align-items: baseline;
    gap: 0.4rem;
  }

  strong {
    /* Both the amount and the rate can give up room before either is clipped. */
    min-width: 0;
    font-size: 1.05rem;
    font-weight: 700;
  }

  /* Smaller letters don't make lines higher or lower. */
  span {
    line-height: 0;
  }

  small {
    overflow: hidden;
    color: var(--text-soft);
    font-size: min(0.8rem, 3.1vw);
    text-overflow: ellipsis;
  }

  /* Two rows of the same length, rather than one that is cut short. */
  @media (min-width: 48rem) and (max-width: 71.99rem) {
    .many {
      grid-template-columns: repeat(round(up, var(--count) / 2, 1), minmax(0, 10.5rem));
    }
  }

  /* On phones there is just enough room for four amounts beside each other,
     or five on all but the narrowest. */
  @media (max-width: 47.99rem) {
    dl {
      gap: 0.3rem 0.4rem;
    }

    .many {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    dd {
      flex-direction: column;
      align-items: stretch;
      gap: 0;
    }

    dt {
      font-size: 0.85rem;
    }

    strong {
      font-size: clamp(0.95rem, 4.3vw, 1.15rem);
    }

    .many .line {
      display: none;
    }

    .many small {
      min-height: 1.2em;
      font-size: 0.7rem;
    }

    .many svg {
      width: 0.7rem;
    }

    .many div {
      column-gap: 0.25rem;
    }

    .many dt {
      font-size: 0.78rem;
    }

    .many strong {
      font-size: clamp(0.8rem, 3.6vw, 1rem);
    }
  }

  @media (min-width: 23rem) and (max-width: 47.99rem) {
    .five {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .five strong {
      font-size: min(1rem, 3.4vw);
    }

    .five small {
      font-size: min(0.7rem, 2.75vw);
    }
  }
</style>
