<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { accentOf } from '../engine/games'
  import type { QueueView, Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { arrive } from './motion'
  import { costs, gameOf } from './shop'

  let { queue }: { queue: QueueView } = $props()

  const words = $derived(text.shop.queue)
  const id = $props.id()
  const prices = $derived(new Map(engine.offers!.map(({ upgrade, price }) => [upgrade, price])))

  /** The part of the price that is in stock, from 0 to 1. */
  function saved(upgrade: Upgrade): number {
    const { stock } = engine.view!
    const price = prices.get(upgrade)
    return price ? Math.min(1, ...costs(price).map((name) => stock[name] / price[name])) : 0
  }
</script>

<section class="queue" aria-labelledby={id}>
  <h3 {id}>{words.heading}</h3>
  <!-- As wide as it will ever be, so that nothing moves when it fills up. -->
  <ol>
    {#each { length: queue.slots }, at (at)}
      {const upgrade = $derived(queue.upgrades[at])}
      <li>
        {#if upgrade}
          {const name = $derived(upgrades[upgrade].name)}
          {#key upgrade}
            <button
              type="button"
              in:arrive
              style:--accent={accentOf(gameOf(upgrade))}
              aria-label={words.remove(name, text.games[gameOf(upgrade)])}
              title={name}
              onclick={() => engine.act({ queue: { upgrade, on: false } })}
            >
              <span class="saved" style:scale="1 {saved(upgrade)}"></span>
              <Icon path={icons[upgrade]} />
            </button>
          {/key}
        {/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  section {
    display: grid;
    gap: 0.5rem;
    margin-bottom: 1.1rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  ol {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    padding: 0;
    list-style: none;
  }

  li {
    width: 2.75rem;
    height: 2.75rem;
    border: var(--line-width) dashed var(--text-soft);
    border-radius: var(--radius);
  }

  li:has(button) {
    border-color: transparent;
  }

  button {
    position: relative;
    isolation: isolate;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    margin: calc(-1 * var(--line-width));
    border: calc(var(--line-width) * 1.5) solid var(--accent);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--accent);
    cursor: pointer;
    overflow: hidden;
    touch-action: manipulation;
  }

  .saved {
    position: absolute;
    z-index: -1;
    inset: 0;
    background: color-mix(in srgb, var(--accent) 24%, transparent);
    transform-origin: bottom;
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      border-color: var(--text);
      color: var(--text);
    }
  }
</style>
