<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { Offer, Stock } from '../engine/protocol'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import Deal from './Deal.svelte'
  import { icons } from './icons'
  import { costs } from './shop'
  import { suggest } from './where.svelte'

  /** Something on sale, which has a price as long as there is more of it. */
  let { offer }: { offer: Offer } = $props()

  const words = $derived(text.shop)
  const sold = $derived(upgrades[offer.upgrade])
  const price = $derived(offer.price!)
  const resources = $derived(costs(price))

  const seconds = $derived.by(() => {
    const { stock, rates } = engine.view!
    const wait = (name: keyof Stock) => {
      const missing = price[name] - stock[name]
      return missing <= 0 ? 0 : rates[name] > 0 ? missing / rates[name] : Infinity
    }
    const longest = Math.max(...resources.map(wait))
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

  const queue = $derived(engine.queue)
  const hasRoom = $derived(queue && queue.upgrades.length < queue.slots)
  const queued = $derived(queue?.upgrades.includes(offer.upgrade) ?? false)

  // The first affordable upgrade can be below the fold, past an expensive tool.
  const first = $derived(
    offer.upgrade === 'minesYield' &&
      offer.affordable &&
      engine.build?.edition === 1 &&
      !engine.volume &&
      !engine.offers?.some(({ level }) => level > 0),
  )
  let boughtFirst = $state(false)
  $effect(() => {
    if (!boughtFirst) return
    const timer = setTimeout(() => (boughtFirst = false), 3200)
    return () => clearTimeout(timer)
  })

  /** Buys it, or else puts it on the queue or takes it off. */
  function choose() {
    const { affordable, upgrade } = offer
    if (affordable) {
      boughtFirst = first
      engine.act({ buy: upgrade })
    } else if (queued || hasRoom) {
      engine.act({ queue: { upgrade, on: !queued } })
    }
  }
</script>

<Deal
  name={sold.name}
  tool={offer.tool}
  icon={icons[offer.upgrade]}
  price={resources.map((resource) => [resource, price[resource]])}
  effect={sold.effect(offer.now, offer.next)}
  extra={[
    queued && words.queue.listed(offer.tool),
    boughtFirst && offer.level === 1 ? words.quartz : note,
  ]}
  dear={!offer.affordable}
  {queued}
  level={offer.level}
  data-upgrade={offer.upgrade}
  data-intro={first || undefined}
  aria-disabled={!offer.affordable && !queued && !hasRoom}
  onclick={choose}
  {@attach first ? suggest : undefined}
/>
