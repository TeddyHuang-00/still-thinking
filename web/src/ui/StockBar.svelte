<script lang="ts">
  import { madeBy } from '../engine/games'
  import type { Stock } from '../engine/protocol'
  import { text } from '../text'

  interface Props {
    stock: Stock
    /** The change each second. */
    rates: Stock
    /** Which resources the player has met. */
    known: (keyof Stock)[]
  }

  let { stock, rates, known }: Props = $props()
</script>

<dl class={{ many: known.length > 4 }} style:--count={known.length}>
  {#each known as name (name)}
    <div style:--accent="var(--{madeBy[name]}-accent)">
      <dt>{text.stock[name]}</dt>
      <dd>
        <strong data-stock={name}>{text.amount(stock[name])}</strong>
        <small>{text.rate(rates[name])}</small>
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
    font-size: clamp(0.95rem, 4.7vw, 1.3rem);
    font-weight: 800;
  }

  small {
    min-height: 1.15em;
    color: var(--text-soft);
    font-size: 0.8rem;
  }

  /* On phones there is just enough room for the amounts. */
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
      display: none;
    }
  }

  @media (min-width: 23rem) and (max-width: 47.99rem) {
    .many {
      grid-template-columns: repeat(var(--count), 1fr);
    }

    .many strong {
      font-size: min(1rem, 3.6vw, 22vw / var(--count));
    }

    .many dt {
      font-size: min(0.72rem, 19vw / var(--count));
    }
  }

  @media (min-width: 72rem) {
    div {
      min-width: 7rem;
    }
  }
</style>
