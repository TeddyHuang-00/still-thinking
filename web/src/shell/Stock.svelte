<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { madeBy } from '../engine/games'
  import type { Stock } from '../engine/protocol'
  import { text } from '../text'
  import { shapeOf, shrinkNames } from '../ui/shrink'

  /** Everything in stock on one line, or on as many as it takes. */
  let { known }: { known: (keyof Stock)[] } = $props()

  const stock = $derived(engine.view!.stock)
  const rates = $derived(engine.view!.rates)
  const amounts = $derived(shapeOf(known.map((name) => text.amount(stock[name]))))
  const income = $derived(shapeOf(known.map((name) => text.rate(rates[name]))))
</script>

<dl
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
  /* In columns, so that nothing moves when a number gets longer. */
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
    gap: 0.1rem 1rem;
    font-variant-numeric: tabular-nums;
  }

  div {
    display: flex;
    gap: 1ch;
    white-space: nowrap;
  }

  dt {
    color: var(--accent);
  }

  dd {
    display: flex;
    gap: 1ch;
  }

  /* The outer line stays the same height when a long value needs smaller type. */
  span {
    line-height: 0;
  }

  /* Reserve the usual width on wide screens. */
  strong {
    min-width: 7ch;
    font-weight: 700;
  }

  small {
    min-width: 8ch;
    color: var(--text-soft);
    font-size: 1em;
  }

  @media (max-width: 47.99rem) {
    dl {
      grid-template-columns: repeat(auto-fit, minmax(5rem, 1fr));
      gap: 0.2rem 0.5rem;
    }

    div {
      display: grid;
      gap: 0;
      line-height: 1.25;
    }

    dt {
      overflow: hidden;
      font-size: 0.75rem;
      text-overflow: ellipsis;
    }

    dd {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }

    strong,
    small {
      min-width: 0;
    }

    small {
      min-height: 1.25em;
      font-size: 0.7rem;
    }
  }
</style>
