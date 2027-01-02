import { games, guests, isGame, playerBoard, playing, type PageId, type Play } from './games'
import { session } from '../preferences'
import { untrack } from 'svelte'
import type {
  GameId,
  Absence,
  Action,
  ExportReply,
  Feat,
  FileState,
  ImportReply,
  Inactive,
  PreviewReply,
  RecordsView,
  Request,
  SaveProblem,
  Update,
  Upgrade,
  View,
} from './protocol'

export type Phase =
  | { name: 'loading' }
  | { name: 'playing' }
  | { name: 'elsewhere' }
  | { name: 'unreadable'; problem: SaveProblem; text: string }
  | { name: 'missing' }
  | { name: 'crashed'; reason: string }

/** The page about versions appears once this much of the first one is done. */
const IN_SIGHT = 0.1

export const PLACE_KEY = 'still-thinking:page'
const remembered = session.get(PLACE_KEY)
export const initialPage =
  [...games, ...guests, 'progress' as const].find((page) => page === remembered) ?? 'mines'

/** The interface's side of the engine. */
class EngineClient {
  phase = $state.raw<Phase>({ name: 'loading' })
  view = $state.raw<View>()
  /** Set after a long time away, until the player has read about it. */
  absence = $state.raw<Absence>()
  /** The statistics, kept up to date only while somebody reads them. */
  records = $state.raw<RecordsView>()
  // Separate, so that a desk redraws only when its own board changes.
  mines = $derived(this.view?.mines)
  merge = $derived(this.view?.merge)
  tower = $derived(this.view?.tower)
  snake = $derived(this.view?.snake)
  sudoku = $derived(this.view?.sudoku)
  pipes = $derived(this.view?.pipes)
  nonogram = $derived(this.view?.nonogram)
  arrows = $derived(this.view?.arrows)
  password = $derived(this.view?.password)
  reversi = $derived(this.view?.reversi)
  life = $derived(this.view?.life)
  hooks = $derived(this.view?.hooks)
  gallery = $derived(this.view?.gallery)
  volume = $derived(this.view?.volume)
  crews = $derived(this.view?.crews)
  offers = $derived(this.view?.offers)
  build = $derived(this.view?.build)
  power = $derived(this.view?.power)
  queue = $derived(this.view?.queue)
  controls = $derived(this.view?.controls)
  /** Successive edits build on the latest layout, even when the worker is busy. */
  #edits = 0
  #layout = $state.raw<View['controls']['bindings']>()
  bindings = $derived(this.#layout ?? this.controls?.bindings)
  feats = $derived(this.view?.feats)
  /** Whether there is anything to spend or to risk yet. */
  hasStarted = $derived.by(() => {
    if (!this.view) return false
    const { stock, mines, build, offers } = this.view
    const bought = offers.some((offer) => offer.level > 0)
    return stock.ore > 0 || mines.haul > 0 || build.edition > 1 || bought
  })
  /** Whether the first reset is within sight, or has been before. */
  knowsVersions = $derived.by(() => {
    const { build, volume } = this
    if (!build) return false
    const inSight = build.pending > 0 || build.progress > IN_SIGHT
    return inSight || build.edition > 1 || (volume?.number ?? 1) > 1
  })
  /** The level of every upgrade that is on offer. */
  #levels = $derived(new Map(this.offers?.map((offer) => [offer.upgrade, offer.level])))
  saving = $state(true)
  /** The copy of the save in a file of the player's. */
  file = $state.raw<FileState>({ is: 'none' })
  /** Those who hear of every action, before the engine has carried it out. */
  readonly onact: ((action: Action) => void)[] = []
  /** An accepted move, or a fresh start when the game was replaced. */
  onplayed?: (action?: Action) => void
  /** Hears of what the queue has bought. */
  onbought?: (upgrade: Upgrade) => void
  /** Hears of new achievements. */
  onfeat?: (feat: Feat) => void
  /** Those who hear of everything that changes in a game, but not of another game. */
  readonly onchange = new Set<(before: View, after: View) => void>()
  /** Whether the game was taken from another tab just now. */
  #hoards = false
  #worker?: Worker
  #requests = new AbortController()
  /** The first move may still be in transit when a player leaves or restarts. */
  #pending = $state<Partial<Record<GameId, number>>>({})

  start() {
    try {
      this.#worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    } catch {
      this.#stop({ name: 'missing' })
      return
    }
    this.#worker.onmessage = ({ data }: MessageEvent<Update>) => this.#receive(data)
    this.#worker.onerror = ({ message }) => {
      if (message || this.phase.name !== 'loading') this.#stop({ name: 'crashed', reason: message })
      else {
        // The theme may already have replaced the HTML loading screen.
        this.#stop({ name: 'missing' })
        dispatchEvent(new Event('stuck'))
      }
    }
    // Send the desk before the theme and language finish loading. A slow
    // network must not give Autoplay time to take over a manual board.
    this.attend(initialPage)
    if (document.hidden) this.#send({ type: 'hidden', on: true })
    document.addEventListener('visibilitychange', () => {
      this.#send({ type: 'hidden', on: document.hidden })
    })
  }

  attend(page: PageId) {
    this.#send({ type: 'attend', board: page === 'progress' ? null : playerBoard(page) })
  }

  noHelp(game: Play) {
    const choices = this.controls?.noHelp
    return !!(isGame(game) ? choices?.games[games.indexOf(game)] : choices?.[game])
  }

  pending(game: GameId) {
    return Boolean(this.#pending[game])
  }

  #track(action: Action, change: 1 | -1) {
    if (typeof action === 'object' && 'bind' in action) {
      this.#edits += change
      if (change > 0) this.#layout = action.bind
      else if (!this.#edits) this.#layout = undefined
      return
    }
    const game = playing(action)
    if (!game) return
    const before = untrack(() => this.#pending[game] ?? 0)
    this.#pending[game] = Math.max(0, before + change)
  }

  act(action: Action) {
    this.#track(action, 1)
    this.#send({ type: 'act', action })
    for (const hear of this.onact) hear(action)
  }

  /** Stops what moves by itself, for when the player looks elsewhere. */
  pause() {
    // An effect that asks for this must not run again with every step of the snake.
    if (untrack(() => this.snake?.board.status === 'live' || this.pending('snake')))
      this.act({ snake: 'pause' })
  }

  /** Asks for every step of the snake for as long as it can be seen. */
  watch(on: boolean) {
    this.#send({ type: 'watch', on })
  }

  /** A fixed set of figures for one card or one reading of the news. */
  async snapshot() {
    try {
      return await this.#ask<RecordsView>({ type: 'snapshot' })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
      return undefined
    }
  }

  /** Asks for statistics for as long as somebody reads them. */
  count(on: boolean) {
    this.records = undefined
    this.#send({ type: 'count', on })
  }

  /** Notes an achievement that only the page can see. */
  achieve(feat: Feat) {
    const { feats } = this
    if (feats && !feats.got.includes(feat)) this.#send({ type: 'act', action: { achieve: feat } })
  }

  isOpen(game: Play): boolean {
    return Boolean(this[game])
  }

  /** Whether a game follows another rule by now. */
  isTwisted(game: Play): boolean {
    return this.volume?.twisted.includes(game as GameId) ?? false
  }

  level(upgrade: Upgrade): number {
    return this.#levels.get(upgrade) ?? 0
  }

  takeOver() {
    if (this.phase.name !== 'elsewhere') return
    this.#requests = new AbortController()
    this.phase = { name: 'loading' }
    this.#hoards = true
    this.#send({ type: 'takeOver' })
  }

  async startOver(): Promise<SaveProblem | undefined> {
    const { problem } = await this.#ask<ImportReply>({ type: 'startOver' })
    if (problem && this.phase.name === 'unreadable') this.phase = { ...this.phase, problem }
    return problem
  }

  async exportSave(): Promise<string> {
    const { text } = await this.#ask<ExportReply>({ type: 'export' })
    return text
  }

  previewSave(text: string) {
    return this.#ask<PreviewReply>({ type: 'preview', text })
  }

  /** Replaces the current game. Resolves to the reason if it can't. */
  async importSave(text: string): Promise<SaveProblem | undefined> {
    const { problem } = await this.#ask<ImportReply>({ type: 'import', text })
    return problem
  }

  /** Copies the save to a file from now on. */
  link(handle: FileSystemFileHandle) {
    // What was wrong with another file doesn't matter any more.
    if (this.file.is === 'none') this.file = { is: 'none' }
    this.#send({ type: 'link', handle })
  }

  unlink() {
    this.#send({ type: 'unlink' })
  }

  /** Decides between the game in this browser and the one in the file. */
  settle(keep: 'here' | 'there') {
    this.#send({ type: 'settle', keep })
  }

  #resetPending() {
    this.#pending = {}
    this.#edits = 0
    this.#layout = undefined
  }

  #receive(update: Update) {
    switch (update.type) {
      case 'refused':
        this.#track(update.action, -1)
        break
      case 'view': {
        if (update.anew) this.#resetPending()
        if (update.played) this.#track(update.played, -1)
        // What hasn't changed stays the same object, so that nothing redraws for it.
        const view = { ...(update.anew ? {} : this.view), ...update.parts } as View
        if (update.anew) this.records = undefined
        else this.#follow(view)
        this.#show(view, update.anew)
        if (update.anew || update.played) this.onplayed?.(update.played)
        if (this.phase.name !== 'playing') this.phase = { name: 'playing' }
        if (this.#hoards) this.achieve('tabHoarder')
        this.#hoards = false
        break
      }
      case 'snake':
        if (this.view) this.#show({ ...this.view, snake: update.snake })
        break
      case 'records':
        this.records = update.records
        break
      case 'absence':
        this.absence = update.absence
        break
      case 'elsewhere':
        this.#leave({ name: 'elsewhere' })
        break
      case 'unreadable':
        this.phase = { name: 'unreadable', problem: update.problem, text: update.text }
        break
      case 'file':
        this.file = update.state
        break
      case 'saving':
        this.saving = update.on
        break
      case 'missing':
        this.#stop({ name: 'missing' })
        break
      case 'crashed':
        this.#stop({ name: 'crashed', reason: update.reason })
        break
    }
  }

  #show(next: View, anew = false) {
    const before = this.view
    this.view = next
    if (before && !anew) for (const hear of this.onchange) hear(before, next)
  }

  #follow(next: View) {
    for (const upgrade of this.queue?.upgrades ?? []) {
      const offer = next.offers.find((offer) => offer.upgrade === upgrade)
      if (offer && offer.level > this.level(upgrade)) this.onbought?.(upgrade)
    }
    const known = this.feats?.got
    if (known && next.feats.got.length > known.length) {
      for (const feat of next.feats.got.slice(known.length)) this.onfeat?.(feat)
    }
  }

  #leave(phase: Phase) {
    this.#requests.abort()
    this.#resetPending()
    this.phase = phase
    this.view = undefined
    this.absence = undefined
    this.records = undefined
    this.file = { is: 'none' }
    this.#hoards = false
  }

  #stop(phase: Phase) {
    this.#worker?.terminate()
    this.#worker = undefined
    this.#leave(phase)
  }

  #send(request: Request, transfer: Transferable[] = []) {
    this.#worker?.postMessage(request, transfer)
  }

  async #ask<Reply extends ImportReply | ExportReply | PreviewReply | RecordsView>(
    request: Request,
  ): Promise<Reply> {
    const { signal } = this.#requests
    signal.throwIfAborted()
    const { port1, port2 } = new MessageChannel()
    return new Promise((resolve, reject) => {
      const close = () => {
        signal.removeEventListener('abort', cancel)
        port1.close()
      }
      const cancel = () => {
        close()
        reject(new DOMException('Game closed', 'AbortError'))
      }
      signal.addEventListener('abort', cancel)
      port1.onmessage = ({ data }: MessageEvent<Reply | Inactive>) => {
        if ('problem' in data && data.problem === 'inactive') return cancel()
        close()
        resolve(data as Reply)
      }
      this.#send(request, [port2])
    })
  }
}

export const engine = new EngineClient()
