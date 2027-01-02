<script lang="ts">
  import { accentOf } from '../engine/games'
  import type { Absence, Stock, Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import { appearance } from '../themes/appearance.svelte'
  import Button from './Button.svelte'
  import BuyAll from './BuyAll.svelte'
  import Dialog from './Dialog.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { gameOf } from './shop'

  let { absence, onclose }: { absence: Absence; onclose: () => void } = $props()

  const words = $derived(text.away)
  const Greeting = $derived(appearance.theme!.layout?.greeting)
  const changed = $derived(
    (Object.keys(absence.earned) as (keyof Stock)[]).filter((name) => absence.earned[name] !== 0),
  )
  const bought = $derived.by(() => {
    const times = new Map<Upgrade, number>()
    for (const upgrade of absence.bought) times.set(upgrade, (times.get(upgrade) ?? 0) + 1)
    return [...times]
  })
</script>

<Dialog heading={words.heading} {onclose}>
  {#snippet children(close)}
    {#if Greeting}<Greeting />{/if}
    <p>{words.about(absence.seconds, absence.worked)}</p>
    {#if absence.editions > 0}<p>{words.versions(absence.editions)}</p>{/if}
    {#if changed.length > 0}
      {#if bought.length || absence.editions}<h3>{words.before}</h3>{/if}
      <dl>
        {#each changed as name (name)}
          {const net = $derived(absence.earned[name])}
          <div>
            <dt>{text.stock[name]}</dt>
            <dd class={{ spent: net < 0 }}>{net < 0 ? '−' : '+'}{text.amount(Math.abs(net))}</dd>
          </div>
        {/each}
      </dl>
    {/if}
    {#if absence.oreUsed > 0}<p>{words.spent(absence.oreUsed)}</p>{/if}
    {#if bought.length > 0}
      <h3>{words.bought}</h3>
      <ul>
        {#each bought as [upgrade, times] (upgrade)}
          <li style:--accent={accentOf(gameOf(upgrade))}>
            <Icon path={icons[upgrade]} />
            <span>
              {words.item(upgrades[upgrade].name, times)}
              <small>{text.games[gameOf(upgrade)]}</small>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
    <div class="next">
      <Button solid onclick={close}>{words.close}</Button>
      <BuyAll onbuy={close} />
    </div>
  {/snippet}
</Dialog>

<style>
  dl {
    margin-block: 0.5rem;
    border-block: calc(var(--line-width) * 1.5) solid var(--outline);
  }

  h3 {
    font: 700 1.05rem/1.2 var(--font-display);
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12.5rem, 1fr));
    gap: 0.35rem 1rem;
    max-height: 12rem;
    margin-block: 0.5rem 0.75rem;
    padding: 0 0 0.25rem;
    list-style: none;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    line-height: 1.25;
  }

  small {
    display: block;
    color: var(--text-soft);
  }

  li > :global(svg) {
    flex: none;
    color: var(--accent);
  }

  dl > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-block: 0.4rem;
  }

  dl > div + div {
    border-top: var(--line-width) solid var(--line);
  }

  .next {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }

  dd.spent {
    color: var(--danger);
  }

  dd {
    font-size: 1.3rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
</style>
