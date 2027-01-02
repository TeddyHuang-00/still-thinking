<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { Upgrade } from '../engine/protocol'
  import { upgrades } from '../text/upgrades'
  import { later } from '../text/later'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { arrive } from './motion'
  import Sale from './Sale.svelte'
  import { isResearch } from './shop'

  const words = $derived(later.research)
  const id = $props.id()
  const offers = $derived(new Map(engine.offers!.map((offer) => [offer.upgrade, offer])))
  const begun = $derived(engine.offers!.some(({ upgrade }) => isResearch(upgrade)))
  /** Whether there is nothing left to buy of it. */
  const isDone = (upgrade: Upgrade) => offers.has(upgrade) && !offers.get(upgrade)!.price
  const name = (upgrade: Upgrade) => upgrades[upgrade].name
</script>

{#if begun}
  <section aria-labelledby={id} in:arrive={{ from: 1 }}>
    <h3 {id}>{words.heading}</h3>
    <p>{words.about}</p>
    <div class="tree">
      {#each words.branches as branch (branch.name)}
        {const done = $derived(branch.upgrades.filter((upgrade) => isDone(upgrade)))}
        <div>
          <h4>{branch.name}</h4>
          {#if done.length > 0}
            <ul class="done" aria-label={words.done}>
              {#each done as upgrade (upgrade)}
                <li in:arrive><Icon path={icons[upgrade]} />{name(upgrade)}</li>
              {/each}
            </ul>
          {/if}
          <ul>
            {#each branch.upgrades.filter((upgrade) => !isDone(upgrade)) as upgrade (upgrade)}
              {const offer = $derived(offers.get(upgrade))}
              <li class="row">
                {#if offer}
                  <Sale {offer} />
                {:else}
                  <!-- Things to look forward to. -->
                  <span class="icon"><Icon path={icons[upgrade]} /></span>
                  <strong>{name(upgrade)}</strong>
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
    margin-top: 1.1rem;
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
    border-bottom: calc(var(--line-width) * 1.5) solid var(--outline);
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

  /* What there is to be proud of takes little room. */
  .done {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    padding-block: 0.5rem;
  }

  .done li {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.2rem 0.55rem 0.2rem 0.35rem;
    border: var(--line-width) solid var(--box, var(--line));
    border-radius: var(--radius);
    font-size: 0.85rem;
    font-weight: 600;
  }

  .done :global(svg) {
    width: 1.1rem;
    height: 1.1rem;
    color: var(--accent);
  }

  .row {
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
    box-shadow: inset 0 0 0 var(--line-width) var(--line);
    color: var(--text-soft);
  }

  .icon + strong {
    color: var(--text-soft);
    font-weight: 500;
  }
</style>
