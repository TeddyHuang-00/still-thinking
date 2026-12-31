<script lang="ts">
  import { games } from '../../engine/games'
  import type { LifeView } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'

  /** The cells that lend a hand to the agents of their games. */
  let { view }: { view: LifeView } = $props()

  const id = $props.id()
  const words = $derived(later.life)
  const atWork = $derived(
    games.flatMap((game, at) => {
      const cells = view.crew[at]!
      return cells > 0 ? [{ game, cells, more: cells * view.hand * 100 }] : []
    }),
  )
</script>

<section aria-labelledby={id}>
  <h3 {id}>{words.work}</h3>
  {#if atWork.length === 0}<p>{words.nobody}</p>{/if}
  <ul>
    {#each atWork as { game, cells, more } (game)}
      <li style:--colour="var(--{game}-accent)">
        <Icon path={pageIcons[game]} />
        <span>{text.games[game]}<small>{words.cells(cells)}</small></span>
        <b>{words.more(more)}</b>
      </li>
    {/each}
  </ul>
  {#if view.best > 0}<p class="best">{words.best(view.best)}</p>{/if}
</section>

<style>
  section {
    display: grid;
    gap: 0.6rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  /* The theme has written it above already. */
  :global(.titled) h3 {
    display: none;
  }

  p {
    color: var(--text-soft);
    font-size: 0.95rem;
  }

  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 1.5rem minmax(0, 1fr) auto;
    gap: 0.6rem;
    align-items: center;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  li :global(svg) {
    width: 1.5rem;
    height: 1.5rem;
    color: var(--colour);
  }

  small {
    display: block;
    color: var(--text-soft);
    font-size: 0.85rem;
    font-weight: 400;
  }

  b {
    color: var(--colour);
  }

  .best {
    padding-top: 0.6rem;
    border-top: var(--line-width) solid var(--line);
    font-variant-numeric: tabular-nums;
  }
</style>
