<script lang="ts">
  import type { GameId, Stock } from '../engine/protocol'
  import { text } from '../text'

  interface Props {
    stock: Stock
    /** The change each second. */
    rates: Stock
    /** Which resources the player has met. */
    known: (keyof Stock)[]
  }

  let { stock, rates, known }: Props = $props()

  const from: Record<keyof Stock, GameId> = { ore: 'mines', alloy: 'merge', hours: 'tower' }
</script>

<dl>
  {#each known as name (name)}
    <div style:--accent="var(--{from[name]}-accent)">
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
    gap: 0.5rem 1rem;
  }

  div {
    flex: 1;
    min-width: 0;
    padding-left: 0.6rem;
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
    font-size: 1.3rem;
    font-weight: 800;
  }

  small {
    min-height: 1.15em;
    color: var(--text-soft);
    font-size: 0.8rem;
  }

  @media (min-width: 72rem) {
    div {
      min-width: 8.5rem;
    }
  }
</style>
