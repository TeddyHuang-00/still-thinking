<script lang="ts">
  import { games, makes } from '../engine/games'
  import type { Finished, RecordsView } from '../engine/protocol'
  import { text } from '../text'
  import { album } from '../text/album'
  import { count } from '../text/format'
  import Choice from './Choice.svelte'
  import Icon from './Icon.svelte'
  import { pageIcons } from './icons'
  import { reached } from './reached'

  const words = $derived(album.figures)
  const { duration } = $derived(words)

  let { records }: { records: RecordsView } = $props()

  /** Shorter times than all of it, as soon as there has been more than one of them. */
  const spans = $derived({
    ...(records.finished > 0 && { edition: words.spans.edition }),
    ...(records.volumes.length > 0 && { volume: words.spans.volume }),
    all: words.spans.all,
  })
  let span = $state<'edition' | 'volume' | 'all'>('all')
  const tally = $derived(records[span])
  const parts = $derived(reached(records))
  const known = $derived(games.filter((game) => parts.has(game)))
  const solved = (game: (typeof games)[number]) => tally.solved[games.indexOf(game)] ?? 0

  const figures = $derived([
    [words.open, duration(tally.open)],
    [words.played, duration(tally.played)],
    [words.away, duration(tally.away)],
    [words.moves, count(tally.moves)],
    [words.bought, count(tally.bought)],
    [words.lost, count(tally.lost)],
  ])

  /** What each game has paid, and the part of it that came from the player. */
  const earned = $derived(
    known.map((game) => {
      const [hand, bots] = [tally.byHand[makes[game]], tally.byBots[makes[game]]]
      const sum = hand + bots
      const share = sum > 0 ? (100 * hand) / sum : 0
      // Never says that there is nothing, or nothing else, when there is.
      const percent =
        share > 0 && share < 1 ? 1 : share < 100 && share > 99 ? 99 : Math.round(share)
      return { game, sum, percent }
    }),
  )

  const bests = $derived([
    [words.streak, count(records.longestStreak)],
    ...(records.bests.tile > 0 ? [[words.tile, String(2 ** records.bests.tile)]] : []),
    ...(records.bests.bites > 0 ? [[words.bites, words.bitten(records.bests.bites)]] : []),
    ...(records.bests.signal > 0 ? [[words.signal, words.passed(records.bests.signal)]] : []),
    ...(records.bests.cracked > 0 ? [[words.cracked, count(records.bests.cracked)]] : []),
    ...(records.bests.rematches > 0
      ? [[words.outplayed, words.of(records.bests.outplayed, records.bests.rematches)]]
      : []),
    ...(records.bests.alive > 0 ? [[words.alive, count(records.bests.alive)]] : []),
    ...(records.quickest === null ? [] : [[words.quickest, duration(records.quickest!)]]),
  ])
</script>

{#snippet list(rows: string[][])}
  <dl>
    {#each rows as [name, value] (name)}
      <div>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    {/each}
  </dl>
{/snippet}

{#snippet log(heading: string, rows: Finished[])}
  <section>
    <h3>{heading}</h3>
    <table>
      <thead>
        <tr><th>{words.number}</th><th>{words.took}</th><th>{words.acclaim}</th></tr>
      </thead>
      <tbody>
        {#each rows.toReversed() as { number, took, acclaim } (number)}
          <tr>
            <td>{number}</td>
            <td>{duration(took)}</td>
            <td>+{count(acclaim)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
{/snippet}

{#if Object.keys(spans).length > 1}
  <Choice legend={words.span} options={spans} value={span} onchoose={(next) => (span = next)} />
{/if}
<div class="columns">
  <div class="column">
    {@render list(figures)}

    <section>
      <h3>{words.bests}</h3>
      {@render list(bests)}
    </section>
  </div>

  <div class="column">
    <section>
      <h3>{words.earned}</h3>
      <p class="legend" aria-hidden="true">
        <span class="key hand"></span>{words.hand}
        <span class="key"></span>{words.bots}
      </p>
      <ul class="earned">
        {#each earned as { game, sum, percent } (game)}
          <li style:--accent="var(--{game}-accent)">
            <span>{text.stock[makes[game]]}</span>
            <strong>{text.amount(sum)}</strong>
            <small>{sum > 0 ? words.share(percent) : ''}</small>
            <span class="bar" aria-hidden="true">
              {#if sum > 0}
                {#if percent > 0}<span class="hand" style:flex-grow={percent}></span>{/if}
                {#if percent < 100}<span style:flex-grow={100 - percent}></span>{/if}
              {/if}
            </span>
          </li>
        {/each}
      </ul>
    </section>

    <section>
      <h3>{words.solved}</h3>
      <ul class="solved">
        {#each known as game (game)}
          <li style:--accent="var(--{game}-accent)" title={text.games[game]}>
            <Icon path={pageIcons[game]} />
            <span class="visually-hidden">{text.games[game]}</span>
            <strong>{count(solved(game))}</strong>
          </li>
        {/each}
      </ul>
    </section>
  </div>

  {#if records.finished > 0}
    <div class="column wide">
      <p>{words.finished(records.finished)}</p>
      <div class="columns">
        {#if records.editions.length > 0}
          {@render log(records.volumes.length > 0 ? words.editions : words.first, records.editions)}
        {/if}
        {#if records.volumes.length > 0}
          {@render log(words.volumes, records.volumes)}
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .columns {
    display: grid;
    align-items: start;
    gap: 1.5rem 3rem;
  }

  .column,
  section {
    display: grid;
    align-content: start;
    gap: 0.6rem;
    min-width: 0;
  }

  .column {
    gap: 1.5rem;
    padding-top: 0.5rem;
  }

  h3 {
    font: 700 1.25rem/1.2 var(--font-display);
  }

  dl div {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding-block: 0.4rem;
    border-bottom: var(--line-width) solid var(--line);
  }

  dt,
  small,
  .legend {
    color: var(--text-soft);
  }

  dd,
  strong,
  td {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  ul {
    padding: 0;
    list-style: none;
  }

  .legend {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.9rem;
  }

  .legend .key + .key,
  .legend .key:last-of-type {
    margin-left: 0.75rem;
  }

  .key {
    width: 1rem;
    height: 0.7rem;
    --accent: var(--text);
  }

  .earned {
    display: grid;
    gap: 0.7rem;
  }

  .earned li {
    display: grid;
    grid-template-columns: 1fr auto 6.5rem;
    align-items: baseline;
    gap: 0.25rem 0.75rem;
  }

  .earned small {
    text-align: end;
  }

  .bar {
    display: flex;
    grid-column: 1 / -1;
    gap: 2px;
    height: 0.7rem;
  }

  .bar:empty {
    border: var(--line-width) solid var(--line);
  }

  /* What bots earn is hatched, so that it isn't told by its colour alone. */
  .bar > span,
  .key {
    min-width: 2px;
    flex-basis: 0;
    outline: var(--line-width) solid var(--accent);
    outline-offset: calc(-1 * var(--line-width));
    background: repeating-linear-gradient(
      135deg in srgb,
      transparent 0 3px,
      color-mix(in srgb, var(--accent) 55%, transparent) 3px 5px
    );
  }

  .key {
    flex: none;
  }

  .bar > .hand,
  .key.hand {
    background: var(--accent);
  }

  .solved {
    display: grid;
    grid-template-columns: repeat(4, auto);
    justify-content: space-between;
    gap: 0.75rem 1rem;
  }

  .solved li {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    font-size: 1.15rem;
  }

  .solved :global(svg) {
    color: var(--accent);
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th {
    color: var(--text-soft);
    font-size: 0.9rem;
    font-weight: 400;
  }

  th,
  td {
    padding: 0.35rem 0.5rem 0.35rem 0;
    border-bottom: var(--line-width) solid var(--line);
    text-align: start;
  }

  th:last-child,
  td:last-child {
    padding-right: 0;
    text-align: end;
  }

  @media (min-width: 48rem) {
    .columns {
      grid-template-columns: 1fr 1fr;
    }

    .wide {
      grid-column: 1 / -1;
    }
  }
</style>
