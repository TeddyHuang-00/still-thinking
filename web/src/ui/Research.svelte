<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import { later } from '../text/later'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { arrive } from './motion'
  import Sale from './Sale.svelte'
  import { isResearch } from './shop'

  const words = later.research
  const id = $props.id()
  const offers = $derived(new Map(engine.offers!.map((offer) => [offer.upgrade, offer])))
  const begun = $derived(engine.offers!.some(({ upgrade }) => isResearch(upgrade)))
  const name = (upgrade: Upgrade) => text.shop.upgrades[upgrade].name
</script>

{#if begun}
  <section aria-labelledby={id} in:arrive={{ from: 1 }}>
    <h3 {id}>{words.heading}</h3>
    <p>{words.about}</p>
    <div class="tree">
      {#each words.branches as branch (branch.name)}
        <div>
          <h4>{branch.name}</h4>
          <ul>
            {#each branch.upgrades as upgrade (upgrade)}
              {const offer = $derived(offers.get(upgrade))}
              <li class={{ done: offer && !offer.price }}>
                {#if offer?.price}
                  <Sale {offer} />
                {:else}
                  <!-- Things to look forward to, or to be proud of. -->
                  <span class={['icon', { later: !offer }]}><Icon path={icons[upgrade]} /></span>
                  <strong>{name(upgrade)}</strong>
                  {#if offer}<small>{words.done}</small>{/if}
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </section>
{/if}

<style>
  section {
    display: grid;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  p {
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  h4 {
    padding-bottom: 0.25rem;
    border-bottom: calc(var(--line-width) * 1.5) solid var(--text);
    font: 700 0.95rem/1.3 var(--font-body);
  }

  .tree {
    display: grid;
    gap: 1rem 1.5rem;
  }

  ul {
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 3.3rem;
    border-bottom: var(--line-width) solid var(--line);
  }

  .icon {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.4rem;
    margin-left: 0.4rem;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
  }

  .later {
    background: none;
    box-shadow: inset 0 0 0 var(--line-width) var(--line);
    color: var(--text-soft);
  }

  .later + strong {
    color: var(--text-soft);
    font-weight: 500;
  }

  small {
    margin-left: auto;
    color: var(--text-soft);
  }

  @media (min-width: 48rem) {
    .tree {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
