<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { GameId, Offer, Stock, Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import { sold } from './shop'

  let { game }: { game: GameId } = $props()

  const words = text.shop
  const id = $props.id()
  const here = $derived(engine.offers?.filter((offer) => sold[offer.upgrade] === game) ?? [])
  const open = $derived(
    here.flatMap((offer) =>
      offer.price ? [{ offer, price: offer.price, seconds: wait(offer.price) }] : [],
    ),
  )
  // Opening a game isn't worth listing: the game itself shows it.
  const finished = $derived(
    here.filter(({ price, upgrade }) => !price && !upgrade.endsWith('Desk')),
  )

  const cost = (price: Stock) =>
    (Object.keys(price) as (keyof Stock)[]).filter((name) => price[name] > 0)

  /** Seconds until the bots have earned enough, or nothing if they never will. */
  function wait(price: Stock): number | undefined {
    const { stock, rates } = engine.view!
    const waits = cost(price).map((name) => {
      const missing = price[name] - stock[name]
      return missing <= 0 ? 0 : rates[name] > 0 ? missing / rates[name] : Infinity
    })
    const longest = Math.max(...waits)
    return longest > 0 && longest < 1e7 ? longest : undefined
  }

  function buy(offer: Offer) {
    // Stays focusable while it is too dear, so that keyboards don't lose their place.
    if (offer.affordable) engine.act({ type: 'buy', detail: offer.upgrade })
  }

  const accents: Record<keyof Stock, GameId> = { ore: 'mines', alloy: 'merge', hours: 'tower' }
  const name = (upgrade: Upgrade) => words.upgrades[upgrade].name
</script>

<section aria-labelledby={id}>
  <h3 {id}>{words.heading}</h3>
  <ul>
    {#each open as { offer, price, seconds } (offer.upgrade)}
      <li>
        <button
          type="button"
          data-upgrade={offer.upgrade}
          aria-disabled={!offer.affordable}
          onclick={() => buy(offer)}
        >
          <span class="name">{name(offer.upgrade)}</span>
          <span class="price">
            {#each cost(price) as resource (resource)}
              <b style:--accent="var(--{accents[resource]}-accent)">
                {text.price(price[resource])}
                {text.stock[resource].toLowerCase()}
              </b>
            {/each}
          </span>
          <span class="effect">{words.upgrades[offer.upgrade].effect(offer.now, offer.next)}</span>
          <span class="extra">
            {#if seconds !== undefined}
              {words.soon(seconds)}
            {:else if offer.level > 0}
              {words.level(offer.level, offer.highest)}
            {/if}
          </span>
        </button>
      </li>
    {/each}
  </ul>
  {#if finished.length > 0}
    <p>{words.finished(finished.map((offer) => name(offer.upgrade)))}</p>
  {/if}
</section>

<style>
  section {
    display: grid;
    align-content: start;
    gap: 0.6rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  ul {
    display: grid;
    padding: 0;
    border-block: calc(var(--line-width) * 1.5) solid var(--text);
    list-style: none;
  }

  li + li {
    border-top: var(--line-width) solid var(--line);
  }

  button {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.1rem 0.75rem;
    width: 100%;
    padding: 0.6rem 0.5rem;
    border: 0;
    background: none;
    line-height: 1.3;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 120ms ease-out;
  }

  .name {
    font-weight: 700;
  }

  .price {
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  b {
    padding: 0.1rem 0.4rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--accent) 14%, var(--surface));
    box-shadow: inset 0 0 0 var(--line-width) var(--accent);
    font-weight: 700;
  }

  .effect,
  .extra {
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  .extra {
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  button[aria-disabled='true'] {
    cursor: default;
  }

  [aria-disabled='true'] .name {
    color: var(--text-soft);
    font-weight: 600;
  }

  [aria-disabled='true'] b {
    background: none;
    box-shadow: none;
    color: var(--text-soft);
    font-weight: 500;
  }

  button[aria-disabled='false']:active {
    scale: 0.985;
  }

  @media (hover: hover) and (pointer: fine) {
    button[aria-disabled='false']:hover {
      background: color-mix(in srgb, var(--text) 7%, transparent);
    }
  }

  p {
    color: var(--text-soft);
    font-size: 0.9rem;
  }
</style>
