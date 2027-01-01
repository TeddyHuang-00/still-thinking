<script lang="ts">
  import { tick } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import type { Play } from '../engine/games'
  import type { Offer, Stock } from '../engine/protocol'
  import { text } from '../text'
  import Load from './Load.svelte'
  import { panels } from './panels'
  import BuyAll from './BuyAll.svelte'
  import Chips, { type Chip } from './Chips.svelte'
  import { icons } from './icons'
  import { keyOf } from './keys'
  import { arrive, closeUp } from './motion'
  import Sale from './Sale.svelte'
  import { isResearch, soldOn } from './shop'

  let { game }: { game: Play } = $props()

  /** Longer lists would hide what is worth saving for next. */
  const NEAREST = 4

  const words = $derived(text.shop)
  const id = $props.id()
  const queue = $derived(engine.queue)
  const here = $derived(
    engine.offers?.filter(({ upgrade }) => soldOn(upgrade) === game && !isResearch(upgrade)) ?? [],
  )
  const open = $derived(here.filter((offer) => offer.price))
  /** What a price is worth in ore, which only changes when something is bought. */
  const worth = ({ ore, alloy, hours, charge, insight, flow, plates, signals }: Stock) =>
    ore + 2 * alloy + 5 * hours + 10 * charge + 20 * insight + 50 * flow + 100 * plates + signals
  const byWorth = (a: Offer, b: Offer) => worth(a.price!) - worth(b.price!)
  const tools = $derived(open.filter((offer) => offer.tool).sort(byWorth))
  let all = $state(false)
  const extra = $derived(tools.slice(NEAREST))
  const affordable = $derived(extra.filter((offer) => offer.affordable).length)

  async function toggle(button: HTMLButtonElement) {
    all = !all
    await tick()
    const list = button.closest('ul')
    const next = all ? list?.querySelectorAll<HTMLButtonElement>('[data-upgrade]')[NEAREST] : button
    next?.focus()
    next?.scrollIntoView({ block: 'nearest' })
  }
  const shelves = $derived([
    { name: words.tools, items: all ? tools : tools.slice(0, NEAREST) },
    { name: words.numbers, items: open.filter((offer) => !offer.tool) },
  ])
  const owned = $derived<Chip[]>(
    here.flatMap(({ upgrade, level }) => {
      const { name, tip } = words.upgrades[upgrade]
      return level > 0 && tip
        ? [
            {
              id: upgrade,
              label: name,
              tool: upgrade,
              icon: icons[upgrade],
              key: keyOf(game, upgrade),
            },
          ]
        : []
    }),
  )
</script>

<div class="all"><BuyAll /></div>
{#if queue}
  <Load load={panels.queue} reserve="5.75rem">
    {#snippet children(Queue)}<Queue queue={queue!} />{/snippet}
  </Load>
{/if}
{#each shelves as { name: shelf, items }, at (shelf)}
  {#if items.length > 0}
    <section aria-labelledby="{id}-{at}">
      <h3 id="{id}-{at}">{shelf}</h3>
      <ul class="shelf">
        {#each items as offer (offer.upgrade)}
          <li animate:closeUp in:arrive={{ from: 1 }}>
            <Sale {offer} />
          </li>
        {/each}
        {#if shelf === words.tools && extra.length > 0}
          <li>
            <button
              type="button"
              aria-expanded={all}
              aria-labelledby="{id}-toggle"
              aria-describedby={all ? undefined : `${id}-affordable`}
              onclick={(event) => toggle(event.currentTarget)}
            >
              <span id="{id}-toggle">{all ? words.fewer : words.more(extra.length)}</span>
              {#if !all}<small id="{id}-affordable">{words.affordable(affordable)}</small>{/if}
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
    <Chips group="shop-{game}" chips={owned} label={words.owned} />
  </section>
{/if}

<style>
  .all {
    display: grid;
    margin-bottom: 1.1rem;
  }

  .all:empty {
    display: none;
  }

  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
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
    grid-template-columns: minmax(0, 1fr);
    padding: 0;
    border-block: calc(var(--line-width) * 1.5) solid var(--outline);
    list-style: none;
  }

  li + li {
    border-top: var(--line-width) solid var(--line);
  }

  button {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: center;
    gap: 0.2rem 0.75rem;
    width: 100%;
    min-height: 2.75rem;
    padding: 0.55rem 0.4rem;
    border: 0;
    background: none;
    color: var(--text-soft);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }

  small {
    font-variant-numeric: tabular-nums;
    color: var(--text);
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      background: color-mix(in srgb, var(--text) 7%, transparent);
    }
  }
</style>
