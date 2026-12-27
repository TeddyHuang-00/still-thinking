<script lang="ts" module>
  import type { PageId } from './ui/Nav.svelte'

  const PLACE_KEY = 'still-thinking:page'

  // Kept here, so that another language opens in the same place.
  let chosen = $state((sessionStorage.getItem(PLACE_KEY) ?? 'mines') as PageId)
  let dialog = $state<'menu' | 'records' | 'report'>()
</script>

<script lang="ts">
  import { engine } from './engine/client.svelte'
  import { games, makes } from './engine/games'
  import type { GameId } from './engine/protocol'
  import Mines from './games/mines/Mines.svelte'
  import { load } from './pages'
  import { renew } from './renew'
  import { sound } from './sound/sound.svelte'
  import { text } from './text'
  import { speech } from './text/speech.svelte'
  import { appearance } from './themes/appearance.svelte'
  import AwayDialog from './ui/AwayDialog.svelte'
  import Button from './ui/Button.svelte'
  import CopyButton from './ui/CopyButton.svelte'
  import Nav from './ui/Nav.svelte'
  import { news } from './ui/news.svelte'
  import Notice from './ui/Notice.svelte'
  import StockBar from './ui/StockBar.svelte'
  import Title from './ui/Title.svelte'
  import Icon from './ui/Icon.svelte'
  import { shortcut } from './ui/keys'
  import { met } from './ui/memory'
  import { listen } from './ui/secrets'
  import { soldOn } from './ui/shop'

  const SPEAKER = 'M4 9.5h3.5L12 5.5v13l-4.5-4H4z'
  const SOUNDING = `${SPEAKER}M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11`
  const SILENT = `${SPEAKER}M16 9.5l5 5M21 9.5l-5 5`
  const PROBLEM = 'M4 4.5h16v11.5h-8.5L7 20v-4H4zM12 7.5v3.5M12 13.3v.01'

  /** Shorter absences aren't worth a report. */
  const REPORT_AFTER = 120

  const phase = $derived(engine.phase)

  const pages = $derived.by(() => {
    const { build, offers, volume } = engine
    const open: PageId[] = games.filter((game) => engine.isOpen(game))
    if (engine.knowsVersions) open.push('progress')
    const affordable = (page: PageId) =>
      page === 'progress'
        ? volume?.ready || build!.talents.some((talent) => talent.canLearn)
        : offers!.some((offer) => offer.affordable && soldOn(offer.upgrade) === page)
    return open.map((id) => ({
      id,
      name: id === 'progress' ? appearance.terms.progress : text.games[id as GameId],
      // Points at new games as well.
      hint: affordable(id) || (id !== 'progress' && !met.has(id)),
      surge: engine.power?.surge?.running[games.indexOf(id as GameId)],
    }))
  })
  const known = $derived(games.filter((game) => engine.isOpen(game)).map((game) => makes[game]))

  /** A new edition closes pages, perhaps even the one being read. */
  const page = $derived(pages.some(({ id }) => id === chosen) ? chosen : 'mines')

  // The game comes back to the same page after a reload.
  $effect(() => {
    if (phase.name === 'playing' && appearance.theme) sessionStorage.setItem(PLACE_KEY, page)
  })

  const agents = $derived.by(() => {
    const boards = engine.crews?.boards
    if (!boards) return 0
    if (page !== 'progress') return boards[page].length
    return games.reduce((sum, game) => sum + boards[game].length, 0) / games.length
  })
  const generation = $derived(engine.volume?.number ?? 1)
  const turbo = $derived(
    page !== 'progress' && (engine.power?.surge?.running[games.indexOf(page)]?.left ?? 0) > 0,
  )
  $effect(() => {
    const scene = { page, games: known.length, agents, generation, turbo, calm: sound.calm }
    sound.follow(phase.name === 'playing' ? scene : undefined)
  })

  function turnTo(id: PageId) {
    if (id !== page)
      sound.play(
        'page',
        pages.findIndex((page) => page.id === id),
      )
    chosen = id
  }

  /** Whether the player would rather decide later which of two games goes on. */
  let undecided = $state(false)
  $effect(() => {
    if (engine.file.is !== 'differs') undecided = false
  })
  const fileNeedsHelp = $derived(!['none', 'kept'].includes(engine.file.is))

  const earned = $derived(Object.values(engine.absence?.earned ?? {}).some((amount) => amount > 0))

  $effect(() => appearance.apply())

  const withAlbum = <Module,>(fetched: Promise<Module>) =>
    Promise.all([fetched, speech.need('album')]).then(([module]) => module)

  function onkeydown(event: KeyboardEvent) {
    listen(event)
    const key = shortcut(event)
    if (key === 'm') sound.toggle()
    const step = { '[': -1, ']': 1 }[key ?? '']
    if (!step) return
    const at = pages.findIndex(({ id }) => id === page) + step
    turnTo(pages.at(at % pages.length)!.id)
  }

  /** Whether there have been news. Their place stays, so that the last ones can leave. */
  let announced = $state(false)
  $effect(() => {
    if (news.waiting.length > 0) announced = true
  })

  // By the time that the player opens a page, it should be there.
  $effect(() => {
    if (!engine.offers) return
    for (const { id } of pages) if (id !== 'mines') load(id).catch(() => {})
  })
</script>

<svelte:window {onkeydown} />

{#if appearance.theme}
  <div class="page">
    <header>
      <Title />
      <div class="actions">
        <Button
          aria-label={sound.muted ? text.menu.unmute : text.menu.mute}
          onclick={() => sound.toggle()}
        >
          <Icon path={sound.muted ? SILENT : SOUNDING} />
        </Button>
        <Button aria-label={text.report.open} onclick={() => (dialog = 'report')}>
          <Icon path={PROBLEM} />
        </Button>
        {#if phase.name === 'playing' && engine.feats && engine.feats.got.length > 0}
          <Button onclick={() => (dialog = 'records')}>
            <span class={{ hint: news.unseen.length > 0 }}>{text.records}</span>
          </Button>
        {/if}
        <Button onclick={() => (dialog = 'menu')}>
          <span class={{ hint: fileNeedsHelp }}>{text.menu.open}</span>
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
        <Notice heading={text.unreadable.heading} body={text.unreadable.body(phase.problem)}>
          {#snippet actions()}
            <CopyButton label={text.unreadable.copy} value={() => phase.text} />
            <Button onclick={() => engine.startOver()}>{text.unreadable.startOver}</Button>
          {/snippet}
        </Notice>
      {:else if phase.name === 'crashed'}
        <Notice heading={text.crashed.heading} body={text.crashed.body}>
          {#snippet actions()}
            <Button solid onclick={() => renew(true)}>{text.crashed.action}</Button>
          {/snippet}
        </Notice>
      {:else if engine.mines && engine.build}
        <div class="bar">
          {#if pages.length > 1}
            <Nav {pages} current={page} label={text.pages} onchoose={turnTo} />
          {/if}
          <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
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
                <Button solid onclick={() => renew(true)}>{text.missing.action}</Button>
              {/snippet}
            </Notice>
          {/await}
        {/if}
      {/if}
    </main>

    {#if dialog === 'menu'}
      {#await import('./ui/Menu.svelte') then { default: Menu }}
        <Menu onclose={() => (dialog = undefined)} oncompare={() => (undecided = false)} />
      {/await}
    {:else if dialog === 'report'}
      {#await import('./ui/Report.svelte') then { default: Report }}
        <Report
          page={pages.find(({ id }) => id === page)?.name ?? text.title}
          onclose={() => (dialog = undefined)}
        />
      {/await}
    {:else if dialog === 'records' && engine.feats}
      {#await withAlbum(import('./ui/Records.svelte')) then { default: Records }}
        <Records onclose={() => (dialog = undefined)} />
      {/await}
    {:else if engine.file.is === 'differs' && !undecided}
      {const file = $derived(engine.file)}
      {#await import('./ui/Versus.svelte') then { default: Versus }}
        <Versus state={file} onclose={() => (undecided = true)} />
      {/await}
    {:else if engine.absence && engine.absence.seconds > REPORT_AFTER && earned}
      <AwayDialog absence={engine.absence} onclose={() => (engine.absence = undefined)} />
    {/if}

    {#if phase.name === 'playing' && engine.build}
      {#await import('./ui/Reminder.svelte') then { default: Reminder }}
        <Reminder />
      {/await}
    {/if}

    {#if news.waiting.length > 0 || announced}
      {#await withAlbum(import('./ui/News.svelte')) then { default: News }}
        <News onopen={() => (dialog = 'records')} />
      {/await}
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

  .actions {
    display: flex;
    gap: 0.5rem;
  }

  /* There are stamps that the player hasn't looked at. */
  .hint {
    position: relative;
  }

  .hint::after {
    position: absolute;
    top: -0.2rem;
    left: calc(100% + 0.1rem);
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--danger);
    content: '';
  }

  .bar {
    position: sticky;
    z-index: 1;
    top: 0;
    padding-block: 0.5rem;
    border-bottom: var(--line-width) solid var(--line);
    background: var(--background);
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
