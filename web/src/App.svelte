<script lang="ts" module>
  import { initialPage, PLACE_KEY } from './engine/client.svelte'
  import type { PageId } from './engine/games'
  import { session } from './preferences'

  // Kept here, so that another language opens in the same place.
  let chosen = $state<PageId>(initialPage)
  let dialog = $state<'menu' | 'records' | 'report' | 'words' | 'changes' | 'languages'>()
</script>

<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { engine } from './engine/client.svelte'
  import { games, guests, isGame, makes } from './engine/games'
  import Mines from './games/mines/Mines.svelte'
  import { load } from './pages'
  import { latest } from './releases/news'
  import { restart } from './renew'
  import { sound } from './sound/sound.svelte'
  import { text } from './text'
  import { clock } from './text/format'
  import { speech } from './text/speech.svelte'
  import { appearance } from './themes/appearance.svelte'
  import type { Tool } from './themes/types'
  import Button from './ui/Button.svelte'
  import CopyButton from './ui/CopyButton.svelte'
  import { edge } from './ui/edge.svelte'
  import { news } from './ui/news.svelte'
  import Load from './ui/Load.svelte'
  import Notice from './ui/Notice.svelte'
  import UsualFrame from './ui/UsualFrame.svelte'
  import { shortcut } from './ui/keys'
  import { met } from './ui/memory'
  import { menu as parts } from './ui/menu.svelte'
  import { pager } from './ui/turn'
  import { admire, lift, listen, print, touch } from './ui/secrets'
  import { soldOn } from './ui/shop'
  import { update } from './ui/update.svelte'
  import { fetchAhead, windows } from './windows'

  const SPEAKER = 'M4 9.5h3.5L12 5.5v13l-4.5-4H4z'
  const SOUNDING = `${SPEAKER}M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11`
  const SILENT = `${SPEAKER}M16 9.5l5 5M21 9.5l-5 5`
  /** A letter of two alphabets, for those who can read only one. */
  const LANGUAGES =
    'M3 5.5h10.5M8.2 3v2.5M11.6 5.5c-.7 4-3.6 7.2-8.1 8.8M5.2 8.5c1 2.4 3 4.4 5.6 5.5M12 21l4.5-10.5L21 21M13.6 17.4h5.8'
  const PAGE = 'M6 3h8l4 4v14H6zM14 3v4h4'
  const COPIED = `${PAGE}M9 14l2.2 2.2L15 12`
  const NOT_COPIED = `${PAGE}M12 11v4M12 17.8v.01`
  const PROBLEM = 'M4 4.5h16v11.5h-8.5L7 20v-4H4zM12 7.5v3.5M12 13.3v.01'

  /** Shorter absences aren't worth a report. */
  const REPORT_AFTER = 120

  const phase = $derived(engine.phase)
  // The theme can be ready while the worker or a save reader is still on its way.
  let delayed = $state(false)
  $effect(() => {
    if (phase.name !== 'loading') return
    const timer = setTimeout(() => (delayed = true), 15_000)
    return () => {
      clearTimeout(timer)
      delayed = false
    }
  })

  let replacing = $state.raw<typeof phase>()
  let resetting = $state(false)

  async function resetUnreadable() {
    if (resetting) return
    resetting = true
    try {
      await engine.startOver()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    } finally {
      resetting = false
      replacing = undefined
    }
  }

  const pages = $derived.by(() => {
    const { build, offers, volume } = engine
    const open: PageId[] = [...games, ...guests].filter((game) => engine.isOpen(game))
    if (engine.knowsVersions) open.push('progress')
    const affordable = (page: PageId) =>
      page === 'progress'
        ? volume?.ready || build!.talents.some((talent) => talent.canLearn)
        : offers!.some((offer) => offer.affordable && soldOn(offer.upgrade) === page)
    return open.map((id) => ({
      id,
      name: id === 'progress' ? text.steps.page : text.games[id],
      // Points at new games as well.
      hint: affordable(id) || (id !== 'progress' && !met.has(id)),
      surge: engine.power?.surge?.running[isGame(id) ? games.indexOf(id) : -1],
    }))
  })
  const known = $derived(games.filter((game) => engine.isOpen(game)).map((game) => makes[game]))

  /** A new edition closes pages, perhaps even the one being read. */
  const page = $derived(pages.some(({ id }) => id === chosen) ? chosen : 'mines')

  // The game comes back to the same page after a reload.
  $effect(() => {
    if (phase.name !== 'playing' || !appearance.theme) return
    // Forget a desk once it closes. Unlocking it again must not pull focus from a new board.
    chosen = page
    session.set(PLACE_KEY, page)
    engine.attend(page)
  })

  const agents = $derived.by(() => {
    const boards = engine.crews?.boards
    if (!boards) return 0
    if (isGame(page)) return boards[page].length
    return games.reduce((sum, game) => sum + boards[game].length, 0) / games.length
  })
  const generation = $derived(engine.volume?.number ?? 1)
  const turbo = $derived(
    isGame(page) && (engine.power?.surge?.running[games.indexOf(page)]?.left ?? 0) > 0,
  )
  $effect(() => {
    const scene = { page, games: known.length, agents, generation, turbo, calm: sound.calm }
    sound.follow(phase.name === 'playing' ? scene : undefined)
  })

  function turnTo(id: PageId) {
    if (phase.name !== 'playing' || !pages.some((page) => page.id === id)) return
    if (id !== page)
      sound.play(
        'page',
        pages.findIndex((page) => page.id === id),
      )
    chosen = id
  }

  $effect(() => void (pager.turnTo = turnTo))

  /** Whether the player would rather decide later which of two games goes on. */
  let deferred = $state.raw<typeof engine.file>()

  /** Newcomers have nothing to lose yet. */
  const mayRemind = $derived(
    engine.isOpen('tower') || engine.build!.edition > 1 || engine.file.is !== 'none' || update.asks,
  )

  const report = $derived.by(() => {
    const away = engine.absence
    if (!away || away.seconds <= REPORT_AFTER) return
    if (
      away.editions ||
      away.bought.length ||
      Object.values(away.earned).some((amount) => amount !== 0)
    )
      return away
  })

  $effect(() => appearance.apply())
  $effect(admire)

  /** Phones have room for five buttons beside the title. */
  const narrow = new MediaQuery('(max-width: 30rem)')

  const tools = $derived.by((): Tool[] => {
    const { menu, records } = text
    const hasLog = phase.name === 'playing' && engine.feats && engine.feats.got.length > 0
    const file: Tool | undefined =
      engine.file.is === 'none'
        ? undefined
        : {
            id: 'file',
            name:
              engine.file.is === 'kept'
                ? menu.copied(engine.file.file, clock(engine.file.at))
                : menu.notCopied(engine.file.file),
            icon: engine.file.is === 'kept' ? COPIED : NOT_COPIED,
            hint: engine.file.is !== 'kept',
            press: () => {
              parts.tab = 'save'
              dialog = 'menu'
            },
          }

    // The Log and linked file may arrive after the player has aimed for a button.
    // Grow from the free end of the toolbar, including the vertical one in Editor.
    const actions: Tool[] = []
    if (file && !narrow.current) actions.push(file)
    if (hasLog)
      actions.push({
        id: 'log',
        name: records,
        hint: news.unseen.length > 0,
        press: () => (dialog = 'records'),
      })
    actions.push(
      {
        id: 'sound',
        name: sound.muted ? menu.unmute : menu.mute,
        icon: sound.muted ? SILENT : SOUNDING,
        press: () => sound.toggle(),
      },
      {
        id: 'language',
        // Also in a language that more people know.
        name: menu.language + (speech.language === 'en' ? '' : ' / Language'),
        icon: LANGUAGES,
        press: () => (dialog = 'languages'),
      },
      file && narrow.current
        ? file
        : {
            id: 'report',
            name: menu.report,
            icon: PROBLEM,
            press: () => (dialog = 'report'),
          },
      {
        id: 'menu',
        name: menu.open,
        hint: update.ready,
        press: () => (dialog = 'menu'),
      },
    )
    return actions
  })

  function onkeydown(event: KeyboardEvent) {
    // A tablet can have a keyboard even when its primary pointer is a finger.
    if (event.code && !event.isComposing && event.key !== 'Escape') parts.keyboard = true
    listen(event)
    const key = shortcut(event)
    if (key === 'sound') sound.toggle()
    const step = { previous: -1, next: 1 }[key ?? '']
    if (!step || phase.name !== 'playing' || pages.length === 0) return
    const at = pages.findIndex(({ id }) => id === page) + step
    turnTo(pages.at(at % pages.length)!.id)
  }

  /** Whether there have been news. Their place stays, so that the last ones can leave. */
  let announced = $state(false)
  let newsLater = $state(false)

  /** Keep the same dismissible loading window until both the stories and progress arrive. */
  async function changes(since: number) {
    const [[{ default: WhatsNew }, published], records] = await Promise.all([
      windows.changes(since),
      engine.snapshot(),
    ])
    return { WhatsNew, published, records }
  }

  $effect(() => {
    if (news.waiting.length > 0) announced = true
  })

  $effect(() => {
    // A theme can load even when the worker cannot. Only a reply from a
    // working engine should allow another round of automatic retries.
    if (phase.name === 'playing' || phase.name === 'elsewhere' || phase.name === 'unreadable')
      session.set('still-thinking:tries', null)
    if (phase.name === 'elsewhere' || phase.name === 'crashed' || phase.name === 'missing') {
      dialog = undefined
      edge.reached = false
      news.skip()
    }
  })

  function warm() {
    if (phase.name === 'playing' && engine.offers) fetchAhead(pages)
  }
  $effect(warm)
</script>

<svelte:window
  ononline={warm}
  {onkeydown}
  ontouchstart={touch}
  ontouchend={lift}
  onbeforeprint={print}
/>

{#if appearance.theme}
  {const Frame = $derived(appearance.theme.layout?.frame ?? UsualFrame)}
  <Frame
    {pages}
    {page}
    onturn={turnTo}
    {tools}
    {known}
    playing={phase.name === 'playing' && Boolean(engine.build)}
  >
    {#if phase.name === 'loading'}
      <div class="loading">
        <p role="status">{text.loading}</p>
        {#if delayed}
          <Button onclick={() => location.reload()}>{text.missing.action}</Button>
        {/if}
      </div>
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
          {#if replacing === phase}
            <Button disabled={resetting} onclick={() => (replacing = undefined)}>
              {text.menu.close}
            </Button>
            <Button disabled={resetting} onclick={resetUnreadable}>
              {resetting ? text.loading : text.unreadable.confirm}
            </Button>
          {:else}
            <Button onclick={() => (replacing = phase)}>{text.unreadable.startOver}</Button>
          {/if}
        {/snippet}
      </Notice>
    {:else if phase.name === 'crashed' || phase.name === 'missing'}
      {const notice = $derived(text[phase.name])}
      <Notice heading={notice.heading} body={notice.body}>
        {#snippet actions()}
          <Button solid onclick={restart}>{notice.action}</Button>
        {/snippet}
      </Notice>
    {:else if engine.mines && engine.build}
      {#if page === 'mines'}
        <Mines />
      {:else}
        {const game = $derived(page)}
        <Load load={() => load(game)}>
          {#snippet children(Page)}<Page />{/snippet}
        </Load>
      {/if}
    {/if}
  </Frame>

  {#if dialog === 'menu'}
    <Load load={windows.menu} onclose={() => (dialog = undefined)}>
      {#snippet children({ default: Menu })}
        <Menu
          onclose={() => dialog === 'menu' && (dialog = undefined)}
          oncompare={() => (deferred = undefined)}
          onnews={() => (dialog = 'changes')}
          onreport={() => (dialog = 'report')}
        />
      {/snippet}
    </Load>
  {:else if dialog === 'report' || dialog === 'words'}
    <Load load={windows.report} onclose={() => (dialog = undefined)}>
      {#snippet children({ default: Report })}
        <Report
          page={pages.find(({ id }) => id === page)?.name ?? text.title}
          first={dialog === 'words' ? 'words' : 'problem'}
          onclose={() => (dialog = undefined)}
        />
      {/snippet}
    </Load>
  {:else if dialog === 'languages'}
    <Load load={windows.languages} onclose={() => (dialog = undefined)}>
      {#snippet children({ default: Languages })}
        <Languages
          onclose={() => dialog === 'languages' && (dialog = undefined)}
          onsuggest={() => (dialog = 'words')}
        />
      {/snippet}
    </Load>
  {:else if dialog === 'changes'}
    <Load load={() => changes(0)} onclose={() => (dialog = undefined)}>
      {#snippet children({ WhatsNew, published, records })}
        <WhatsNew {published} {records} list onclose={() => (dialog = undefined)} />
      {/snippet}
    </Load>
  {:else if dialog === 'records' && engine.feats}
    <Load load={windows.records} onclose={() => (dialog = undefined)}>
      {#snippet children({ default: Records })}
        <Records onclose={() => (dialog = undefined)} />
      {/snippet}
    </Load>
  {:else if edge.reached}
    <Load load={windows.edge} onclose={() => (edge.reached = false)}>
      {#snippet children({ default: Edge })}
        <Edge onclose={() => (edge.reached = false)} />
      {/snippet}
    </Load>
  {:else if engine.file.is === 'differs' && engine.file !== deferred}
    {const file = $derived(engine.file)}
    <Load load={windows.versus} onclose={() => (deferred = file)}>
      {#snippet children({ default: Versus })}
        <Versus state={file} onclose={() => (deferred = file)} />
      {/snippet}
    </Load>
  {:else if report}
    <Load load={windows.away} onclose={() => (engine.absence = undefined)}>
      {#snippet children({ default: AwayDialog })}
        <AwayDialog absence={report} onclose={() => (engine.absence = undefined)} />
      {/snippet}
    </Load>
  {:else if phase.name === 'playing' && engine.view && !newsLater && engine.view.news < latest}
    {const since = $derived(engine.view.news)}
    <Load load={() => changes(since)} onclose={() => (newsLater = true)}>
      {#snippet children({ WhatsNew, published, records })}
        <WhatsNew {published} {records} onclose={() => engine.act({ read: latest })} />
      {/snippet}
    </Load>
  {/if}

  {#if appearance.fetching !== undefined || appearance.failed}
    {#await windows.fetching() then { default: Fetching }}<Fetching />{:catch}<p role="alert">
        {text.fetching.failed}
      </p>{/await}
  {/if}

  {#if phase.name === 'playing' && engine.build && mayRemind}
    {#await windows.reminder() then { default: Reminder }}
      <Reminder />
    {:catch}
      <!-- The file status stays available in the header. -->
    {/await}
  {/if}

  {#if news.waiting.length > 0 || announced}
    {#await windows.news() then { default: News }}
      <News onopen={() => (dialog = 'records')} />
    {:catch}
      <!-- The log still marks unread stickers. -->
    {/await}
  {/if}
{/if}

<style>
  /* Loading normally takes no time, so only mention it when it does. */
  .loading {
    display: grid;
    justify-items: start;
    gap: 1rem;
    padding-block: 2rem;
    @media (prefers-reduced-motion: no-preference) {
      animation: appear 200ms ease-out 600ms backwards;
    }
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }
</style>
