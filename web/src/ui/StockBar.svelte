<script lang="ts">
  import { madeBy } from '../engine/games'
  import type { Stock } from '../engine/protocol'
  import { text } from '../text'
  import { shapeOf, shrinkNames } from './shrink'

  interface Props {
    stock: Stock
    /** The change each second. */
    rates: Stock
    /** Which resources the player has met. */
    known: (keyof Stock)[]
  }

  let { stock, rates, known }: Props = $props()

  const amounts = $derived(shapeOf(known.map((name) => text.amount(stock[name]))))
  const income = $derived(shapeOf(known.map((name) => text.rate(rates[name]))))
</script>

<dl
  class={{ many: known.length > 4, five: known.length === 5, most: known.length > 6 }}
  {@attach shrinkNames([amounts], 'strong', 'strong span')}
  {@attach shrinkNames([income], 'small', 'small span')}
>
  {#each known as name (name)}
    <div style:--accent="var(--{madeBy[name]}-accent)">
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
    display: flex;
    gap: 0.5rem clamp(0.35rem, 3vw, 1rem);
  }

  div {
    flex: 1;
    min-width: 0;
    padding-left: clamp(0.3rem, 1.6vw, 0.6rem);
    border-left: 4px solid var(--accent);
  }

  dt {
    color: var(--text-soft);
    font-size: 0.85rem;
    line-height: 1.2;
  }

  dd {
    display: flex;
    flex-direction: column;
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
    white-space: nowrap;
  }

  strong {
    /* Four of them fit on the narrowest phones. */
    font-size: clamp(0.9rem, 4.4vw, 1.3rem);
    font-weight: 800;
  }

  small {
    min-height: 1.15em;
    color: var(--text-soft);
    font-size: min(0.8rem, 3.1vw);
  }

  /* Smaller letters don't make lines higher or lower. */
  span {
    line-height: 0;
  }

  /* As wide as the longest amount needs, times their number */
  @media (min-width: 48rem) and (max-width: 71.99rem) {
    dl {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
    }

    .many {
      grid-auto-flow: row;
    }
  }

  /* On phones there is just enough room for four amounts beside each other,
     or five on all but the narrowest. */
  @media (max-width: 47.99rem) {
    .many {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.3rem;
    }

    .many div {
      padding-left: 0.25rem;
      border-width: 3px;
    }

    .many dt {
      font-size: 0.72rem;
    }

    .many strong {
      font-size: clamp(0.8rem, 3.6vw, 1rem);
    }

    .many small {
      font-size: min(0.7rem, 2.9vw);
    }
  }

  @media (min-width: 23rem) and (max-width: 47.99rem) {
    .five {
      grid-template-columns: repeat(5, 1fr);
    }

    .five strong {
      font-size: min(1rem, 3.4vw);
    }

    .five small {
      font-size: min(0.7rem, 2.75vw);
    }
  }

  /* A name in two lines would push its amount below the others. */
  @media (min-width: 48rem) {
    dt {
      white-space: nowrap;
    }
  }

  /* In rows of their own, as many in each as there is room for. */
  @media (min-width: 48rem) and (max-width: 71.99rem) {
    .many {
      display: grid;
      flex: 1 1 100%;
      grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
      gap: 0.5rem;
    }
  }

  /* Two even rows look better than a single one that is left over. */
  @media (min-width: 48rem) and (max-width: 57.99rem) {
    .most {
      grid-template-columns: repeat(4, 1fr);
    }
  }

  @media (min-width: 72rem) {
    div {
      min-width: 7rem;
    }
  }
</style>
