<script lang="ts">
  import { engine } from './engine/client.svelte'
  import type { GameId, Stock } from './engine/protocol'
  import Mines from './games/mines/Mines.svelte'
  import { load } from './pages'
  import { text } from './text'
  import { appearance } from './themes/appearance.svelte'
  import AwayDialog from './ui/AwayDialog.svelte'
  import Button from './ui/Button.svelte'
  import Drain from './ui/Drain.svelte'
  import CopyButton from './ui/CopyButton.svelte'
  import Nav, { type PageId } from './ui/Nav.svelte'
  import Notice from './ui/Notice.svelte'
  import SaveDialog from './ui/SaveDialog.svelte'
  import StockBar from './ui/StockBar.svelte'
  import { soldOn } from './ui/shop'

  /** Shorter absences aren't worth a report. */
  const REPORT_AFTER = 120
  /** The page about acclaim appears once it is within sight. */
  const IN_SIGHT = 0.1

  const phase = $derived(engine.phase)
  const otherMode = $derived(appearance.mode === 'light' ? 'dark' : 'light')

  const pages = $derived.by(() => {
    const { merge, tower, snake, build, offers } = engine
    const open: PageId[] = ['mines']
    if (merge) open.push('merge')
    if (tower) open.push('tower')
    if (snake) open.push('snake')
    if (build && (build.edition > 1 || build.pending > 0 || build.progress > IN_SIGHT)) {
      open.push('progress')
    }
    const affordable = (page: PageId) =>
      page === 'progress'
        ? build!.talents.some((talent) => talent.canLearn)
        : offers!.some((offer) => offer.affordable && soldOn(offer.upgrade) === page)
    return open.map((id) => ({
      id,
      name: id === 'progress' ? appearance.theme!.terms.progress : text.games[id as GameId],
      hint: affordable(id),
    }))
  })
  const known = $derived.by(() => {
    const met: (keyof Stock)[] = ['ore']
    if (engine.merge) met.push('alloy')
    if (engine.tower) met.push('hours')
    if (engine.snake) met.push('charge')
    return met
  })

  const surge = $derived(engine.power?.surge)

  let chosen = $state<PageId>('mines')
  /** A new edition closes pages, perhaps even the one being read. */
  const page = $derived(pages.some(({ id }) => id === chosen) ? chosen : 'mines')
  let saving = $state(false)

  const earned = $derived(Object.values(engine.absence?.earned ?? {}).some((amount) => amount > 0))

  $effect(() => appearance.apply())

  // By the time that the player opens a page, it should be there.
  $effect(() => {
    if (!engine.offers) return
    for (const { id } of pages) if (id !== 'mines') load(id).catch(() => {})
  })
</script>

{#if appearance.theme}
  <div class="page">
    <header>
      <h1>{text.title}</h1>
      <div class="actions">
        {#if phase.name === 'playing'}
          <Button onclick={() => (saving = true)}>{text.save.open}</Button>
        {/if}
        <Button onclick={() => appearance.choose(otherMode)}>
          {appearance.theme.terms[otherMode]}
        </Button>
      </div>
    </header>

    {#if !engine.saving}
      <p class="warning" role="alert">{text.notSaving}</p>
    {/if}

    <main>
      {#if phase.name === 'loading'}
        <p class="loading">{text.loading}</p>
      {:else if phase.name === 'elsewhere'}
        <Notice heading={text.elsewhere.heading} body={text.elsewhere.body}>
          {#snippet actions()}
            <Button solid onclick={() => engine.takeOver()}>{text.elsewhere.action}</Button>
          {/snippet}
        </Notice>
      {:else if phase.name === 'unreadable'}
        <Notice heading={text.unreadable.heading} body={text.unreadable.body(phase.reason)}>
          {#snippet actions()}
            <CopyButton label={text.unreadable.copy} value={() => phase.text} />
            <Button onclick={() => engine.startOver()}>{text.unreadable.startOver}</Button>
          {/snippet}
        </Notice>
      {:else if phase.name === 'crashed'}
        <Notice heading={text.crashed.heading} body={text.crashed.body}>
          {#snippet actions()}
            <Button solid onclick={() => location.reload()}>{text.crashed.action}</Button>
          {/snippet}
        </Notice>
      {:else if engine.mines && engine.build}
        <div class="bar">
          {#if pages.length > 1}
            <Nav {pages} current={page} label={text.pages} onchoose={(id) => (chosen = id)} />
          {/if}
          <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
          {#if surge && surge.left > 0}
            <div class="surge"><Drain left={surge.left} lasts={surge.lasts} /></div>
          {/if}
        </div>
        {#if page === 'mines'}
          <Mines />
        {:else}
          {#await load(page)}
            <p class="loading">{text.loading}</p>
          {:then Page}
            <Page />
          {:catch}
            <Notice heading={text.missing.heading} body={text.missing.body}>
              {#snippet actions()}
                <Button solid onclick={() => location.reload()}>{text.missing.action}</Button>
              {/snippet}
            </Notice>
          {/await}
        {/if}
      {/if}
    </main>

    {#if saving}
      <SaveDialog onclose={() => (saving = false)} />
    {:else if engine.absence && engine.absence.seconds > REPORT_AFTER && earned}
      <AwayDialog absence={engine.absence} onclose={() => (engine.absence = undefined)} />
    {/if}
  </div>
{/if}

<style>
  .page {
    max-width: 100rem;
    margin-inline: auto;
    padding: 0.75rem 1rem 2rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: calc(var(--frame-width) * 2) double var(--text);
  }

  h1 {
    margin-right: auto;
    font-size: clamp(1.4rem, 0.8rem + 3vw, 2.75rem);
    font-weight: 900;
    letter-spacing: -0.02em;
  }

  .actions {
    display: flex;
    gap: 0.5rem;
  }

  .bar {
    position: sticky;
    z-index: 1;
    top: 0;
    padding-block: 0.5rem;
    border-bottom: var(--line-width) solid var(--line);
    background: var(--background);
  }

  /* Runs along the line under the bar, on every page. */
  .surge {
    position: absolute;
    inset: auto 0 -2px;
    display: grid;
    height: 4px;
  }

  .surge > :global(span) {
    background: var(--snake-accent);
  }

  @media (max-width: 47.99rem) {
    .page {
      /* Leaves room for the navigation at the bottom. */
      padding-bottom: 6rem;
    }
  }

  @media (min-width: 48rem) {
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 2rem;
    }
  }

  @media (max-width: 30rem) {
    .actions > :global(button) {
      padding-inline: 0.65rem;
    }
  }

  .warning {
    padding-block: 0.75rem;
    color: var(--danger);
    font-weight: 600;
  }

  /* Loading normally takes no time, so only mention it when it does. */
  .loading {
    padding-block: 2rem;
    animation: appear 200ms ease-out 600ms backwards;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }
</style>
