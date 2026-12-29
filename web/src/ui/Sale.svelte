<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { madeBy } from '../engine/games'
  import type { Offer, Stock } from '../engine/protocol'
  import { text } from '../text'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { flash } from './motion'
  import { costs } from './shop'
  import { tips } from './tips.svelte'

  /** Something on sale, which has a price as long as there is more of it. */
  let { offer }: { offer: Offer } = $props()

  const words = $derived(text.shop)
  const sold = $derived(words.upgrades[offer.upgrade])
  const price = $derived(offer.price!)

  const seconds = $derived.by(() => {
    const { stock, rates } = engine.view!
    const wait = (name: keyof Stock) => {
      const missing = price[name] - stock[name]
      return missing <= 0 ? 0 : rates[name] > 0 ? missing / rates[name] : Infinity
    }
    const longest = Math.max(...costs(price).map(wait))
    // Says nothing about what the bots will never earn.
    return longest > 0 && longest < 1e7 ? longest : undefined
  })

  /** A few words under the price. */
  const note = $derived(
    seconds !== undefined
      ? words.soon(seconds)
      : offer.known
        ? words.again
        : offer.level > 0
          ? words.level(offer.level, offer.highest)
          : '',
  )

  /** The game that makes most of what it costs, or only the first. */
  const currency = $derived(madeBy[costs(price)[0]!])

  const queue = $derived(engine.queue)
  const hasRoom = $derived(queue && queue.upgrades.length < queue.slots)
  const queued = $derived(queue?.upgrades.includes(offer.upgrade) ?? false)

  /** Buys it, or else puts it on the queue or takes it off. */
  function choose() {
    const { affordable, upgrade } = offer
    if (affordable) {
      engine.act({ buy: upgrade })
      tips.bought(upgrade)
    } else if (queued || hasRoom) {
      engine.act({ queue: { upgrade, on: !queued } })
    }
  }
</script>

<button
  type="button"
  class={['sale', { tool: offer.tool, dear: !offer.affordable, queued }]}
  data-upgrade={offer.upgrade}
  style:--currency="var(--{currency}-accent, var(--text))"
  style:--on-currency="var(--{currency}-on-accent, var(--background))"
  aria-disabled={!offer.affordable && !queued && !hasRoom}
  onclick={choose}
>
  {#key offer.level}<span class="flash" in:flash></span>{/key}
  {#if offer.tool}
    <span class="icon"><Icon path={icons[offer.upgrade]} /></span>
  {/if}
  <span class="above">
    <span class="name">{sold.name}</span>
    <span class="price">
      {#each costs(price) as resource (resource)}
        <b style:--accent="var(--{madeBy[resource]}-accent)">
          {text.price(price[resource])}
          {text.within(text.stock[resource])}
        </b>
      {:else}
        <b>{words.free}</b>
      {/each}
    </span>
  </span>
  <span class="below">
    <span class="effect">{sold.effect(offer.now, offer.next)}</span>
    {#if queued || note}
      <span class="extra">
        {#if queued}<strong>{words.queue.listed(offer.tool)}</strong>{/if}
        {note}
      </span>
    {/if}
  </span>
</button>

<style>
  button {
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.1rem 0.75rem;
    width: 100%;
    padding: 0.55rem 0.4rem;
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

  .tool {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .flash {
    position: absolute;
    z-index: -1;
    inset: 0;
    background: color-mix(in srgb, var(--accent) 35%, transparent);
    opacity: 0;
  }

  .icon {
    display: grid;
    grid-row: span 2;
    place-items: center;
    width: 2.5rem;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
  }

  .above,
  .below {
    display: flex;
    justify-content: space-between;
    column-gap: 0.75rem;
  }

  /* The price goes below a name whose longest word leaves no room for it. */
  .above {
    flex-wrap: wrap;
  }

  .name {
    flex: 1;
    min-width: min-content;
    font-weight: 700;
  }

  .price {
    margin-inline-start: auto;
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

  /* What it does has all the width that the note at the end leaves, whatever the price. */
  .effect {
    min-width: 0;
  }

  .extra {
    flex: none;
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  /* Stays focusable, so that keyboards don't lose their place. */
  button[aria-disabled='true'] {
    cursor: default;
  }

  .dear .icon {
    background: none;
    box-shadow: inset 0 0 0 var(--line-width) var(--line);
    color: var(--text-soft);
  }

  .dear .name {
    color: var(--text-soft);
    font-weight: 600;
  }

  .dear b {
    background: none;
    box-shadow: none;
    color: var(--text-soft);
    font-weight: 500;
  }

  .queued .icon {
    box-shadow: inset 0 0 0 calc(var(--line-width) * 2) var(--accent);
    color: var(--accent);
  }

  .extra strong {
    margin-inline-end: 0.25rem;
    color: var(--text);
  }

  @media (max-width: 22rem) {
    button {
      column-gap: 0.5rem;
    }

    .price {
      font-size: 0.8rem;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    button[aria-disabled='false']:active {
      scale: 0.985;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:not([aria-disabled='true']):hover {
      background: color-mix(in srgb, var(--text) 7%, transparent);
    }
  }
</style>
