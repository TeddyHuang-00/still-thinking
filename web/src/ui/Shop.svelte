<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { madeBy } from '../engine/games'
  import type { GameId, Offer, Stock, Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import Chips, { type Chip } from './Chips.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { arrive, closeUp, flash } from './motion'
  import Queue from './Queue.svelte'
  import { costs, soldOn } from './shop'
  import { tips } from './tips.svelte'

  let { game }: { game: GameId } = $props()

  /** Longer lists would hide what is worth saving for next. */
  const NEAREST = 4

  const words = text.shop
  const id = $props.id()
  const here = $derived(engine.offers?.filter((offer) => soldOn(offer.upgrade) === game) ?? [])
  const open = $derived(
    here.flatMap((offer) =>
      offer.price
        ? [
            {
              offer,
              sold: words.upgrades[offer.upgrade],
              price: offer.price,
              seconds: wait(offer.price),
            },
          ]
        : [],
    ),
  )
  /** What a price is worth in ore, which only changes when something is bought. */
  const worth = ({ ore, alloy, hours, charge }: Stock) => ore + 2 * alloy + 5 * hours + 10 * charge
  const tools = $derived(
    open.filter(({ offer }) => offer.tool).sort((a, b) => worth(a.price) - worth(b.price)),
  )
  let all = $state(false)
  const far = $derived(all ? 0 : Math.max(0, tools.length - NEAREST))
  const shelves = $derived([
    { name: words.tools, items: tools.slice(0, tools.length - far) },
    { name: words.numbers, items: open.filter(({ offer }) => !offer.tool) },
  ])
  const owned = $derived<Chip[]>(
    here.flatMap(({ upgrade, level }) => {
      const { name, tip } = words.upgrades[upgrade]
      return level > 0 && tip
        ? [{ id: upgrade, label: name, about: tip, icon: icons[upgrade] }]
        : []
    }),
  )

  /** Seconds until the bots have earned enough, or nothing if they never will. */
  function wait(price: Stock): number | undefined {
    const { stock, rates } = engine.view!
    const waits = costs(price).map((name) => {
      const missing = price[name] - stock[name]
      return missing <= 0 ? 0 : rates[name] > 0 ? missing / rates[name] : Infinity
    })
    const longest = Math.max(...waits)
    return longest > 0 && longest < 1e7 ? longest : undefined
  }

  const queue = $derived(engine.queue)
  const hasRoom = $derived(queue && queue.upgrades.length < queue.slots)
  /** Where in the queue something is, starting at 1. */
  const place = (upgrade: Upgrade) => (queue?.upgrades.indexOf(upgrade) ?? -1) + 1

  /** Buys it, or else puts it on the queue or takes it off. */
  function choose({ affordable, upgrade }: Offer) {
    if (affordable) {
      engine.act({ type: 'buy', detail: upgrade })
      tips.bought(upgrade)
    } else if (place(upgrade) > 0 || hasRoom) {
      engine.act({ type: 'queue', detail: { upgrade, on: place(upgrade) === 0 } })
    }
  }
</script>

{#if queue}<Queue {queue} />{/if}
{#each shelves as { name: shelf, items }, at (shelf)}
  {#if items.length > 0}
    <section aria-labelledby="{id}-{at}">
      <h3 id="{id}-{at}">{shelf}</h3>
      <ul>
        {#each items as { offer, sold, price, seconds } (offer.upgrade)}
          {const queued = $derived(place(offer.upgrade))}
          <li animate:closeUp in:arrive={{ from: 1 }}>
            <button
              type="button"
              class={{ tool: offer.tool, dear: !offer.affordable, queued }}
              data-upgrade={offer.upgrade}
              aria-disabled={!offer.affordable && !queued && !hasRoom}
              onclick={() => choose(offer)}
            >
              {#key offer.level}<span class="flash" in:flash></span>{/key}
              {#if offer.tool}
                <span class="icon"><Icon path={icons[offer.upgrade]} /></span>
              {/if}
              <span class="name">{sold.name}</span>
              <span class="price">
                {#each costs(price) as resource (resource)}
                  <b style:--accent="var(--{madeBy[resource]}-accent)">
                    {text.price(price[resource])}
                    {text.stock[resource].toLowerCase()}
                  </b>
                {/each}
              </span>
              <span class="effect">{sold.effect(offer.now, offer.next)}</span>
              <span class="extra">
                {#if queued}<strong>{words.queue.place(queued)}</strong>{/if}
                {#if seconds !== undefined}
                  {words.soon(seconds)}
                {:else if offer.known}
                  {words.again}
                {:else if offer.level > 0}
                  {words.level(offer.level, offer.highest)}
                {/if}
              </span>
            </button>
          </li>
        {/each}
        {#if shelf === words.tools && far > 0}
          <li>
            <button type="button" class="more" onclick={() => (all = true)}>
              {words.more(far)}
            </button>
          </li>
        {/if}
      </ul>
    </section>
  {/if}
{/each}
{#if owned.length > 0}
  <section aria-labelledby="{id}-owned">
    <h3 id="{id}-owned">{words.owned}</h3>
    <Chips chips={owned} label={words.owned} />
  </section>
{/if}

<style>
  section {
    display: grid;
    align-content: start;
    gap: 0.5rem;
  }

  section + section {
    margin-top: 1.1rem;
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
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: 1fr auto;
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
    grid-template-columns: auto 1fr auto;
  }

  .more {
    display: block;
    min-height: 2.75rem;
    color: var(--text-soft);
    font-weight: 600;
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
