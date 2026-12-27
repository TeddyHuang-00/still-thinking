import type {
  Absence,
  Action,
  ExportReply,
  GameId,
  ImportReply,
  Request,
  Update,
  Upgrade,
  View,
} from './protocol'

export type Phase =
  | { name: 'loading' }
  | { name: 'playing' }
  | { name: 'elsewhere' }
  | { name: 'unreadable'; reason: string; text: string }
  | { name: 'crashed' }

/**
 * Keeps each part of the old view that hasn't changed. Views arrive ten times a
 * second, and most parts of the page must not redraw that often.
 */
function merged(old: View | undefined, next: View): View {
  if (!old) return next
  const parts = Object.entries(next).map(([key, part]) => {
    const before = old[key as keyof View]
    return [key, JSON.stringify(before) === JSON.stringify(part) ? before : part]
  })
  return Object.fromEntries(parts) as View
}

/** The interface's side of the engine. */
class EngineClient {
  phase = $state.raw<Phase>({ name: 'loading' })
  view = $state.raw<View>()
  /** Set after a long time away, until the player has read about it. */
  absence = $state.raw<Absence>()
  // Separate, so that a desk redraws only when its own board changes.
  mines = $derived(this.view?.mines)
  merge = $derived(this.view?.merge)
  tower = $derived(this.view?.tower)
  snake = $derived(this.view?.snake)
  sudoku = $derived(this.view?.sudoku)
  pipes = $derived(this.view?.pipes)
  nonogram = $derived(this.view?.nonogram)
  gallery = $derived(this.view?.gallery)
  volume = $derived(this.view?.volume)
  crews = $derived(this.view?.crews)
  offers = $derived(this.view?.offers)
  build = $derived(this.view?.build)
  power = $derived(this.view?.power)
  queue = $derived(this.view?.queue)
  /** Whether there is anything to spend or to risk yet. */
  hasStarted = $derived.by(() => {
    if (!this.view) return false
    const { stock, mines, build, offers } = this.view
    const bought = offers.some((offer) => offer.level > 0)
    return stock.ore > 0 || mines.haul > 0 || build.edition > 1 || bought
  })
  /** The level of every upgrade that is on offer. */
  #levels = $derived(new Map(this.offers?.map((offer) => [offer.upgrade, offer.level])))
  saving = $state(true)
  /** Hears of every action, before the engine has carried it out. */
  onact?: (action: Action) => void
  /** Hears of what the queue has bought. */
  onbought?: (upgrade: Upgrade) => void
  #worker?: Worker

  start() {
    this.#worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    this.#worker.onmessage = ({ data }: MessageEvent<Update>) => this.#receive(data)
    this.#worker.onerror = () => this.#crash()
  }

  act(action: Action) {
    this.#send({ type: 'act', action })
    this.onact?.(action)
  }

  /** Stops what moves by itself, for when the player looks elsewhere. */
  pause() {
    if (this.snake?.board.status === 'live') this.act({ snake: 'pause' })
  }

  /** Asks for every step of the snake for as long as it can be seen. */
  watch(on: boolean) {
    this.#send({ type: 'watch', on })
  }

  isOpen(game: GameId): boolean {
    return Boolean(this[game])
  }

  /** Whether another rule goes for a game in this volume. */
  isTwisted(game: GameId): boolean {
    return this.volume?.twist === game
  }

  level(upgrade: Upgrade): number {
    return this.#levels.get(upgrade) ?? 0
  }

  takeOver() {
    this.phase = { name: 'loading' }
    this.#send({ type: 'takeOver' })
  }

  startOver() {
    this.#send({ type: 'startOver' })
  }

  async exportSave(): Promise<string> {
    const { text } = await this.#ask<ExportReply>({ type: 'export' })
    return text
  }

  /** Replaces the current game. Resolves to an explanation if it can't. */
  async importSave(text: string): Promise<string | undefined> {
    const { error } = await this.#ask<ImportReply>({ type: 'import', text })
    return error
  }

  #receive(update: Update) {
    switch (update.type) {
      case 'view':
        this.#follow(update.view)
        this.view = merged(this.view, update.view)
        if (this.phase.name !== 'playing') this.phase = { name: 'playing' }
        break
      case 'snake':
        if (this.view) this.view = { ...this.view, snake: update.snake }
        break
      case 'absence':
        this.absence = update.absence
        break
      case 'elsewhere':
        this.phase = { name: 'elsewhere' }
        break
      case 'unreadable':
        this.phase = { name: 'unreadable', reason: update.reason, text: update.text }
        break
      case 'notSaving':
        this.saving = false
        break
      case 'crashed':
        this.#crash()
        break
    }
  }

  #follow(next: View) {
    for (const upgrade of this.queue?.upgrades ?? []) {
      const offer = next.offers.find((offer) => offer.upgrade === upgrade)
      if (offer && offer.level > this.level(upgrade)) this.onbought?.(upgrade)
    }
  }

  #crash() {
    this.#worker?.terminate()
    this.phase = { name: 'crashed' }
  }

  #send(request: Request, transfer: Transferable[] = []) {
    this.#worker?.postMessage(request, transfer)
  }

  #ask<Reply>(request: Request): Promise<Reply> {
    const { port1, port2 } = new MessageChannel()
    return new Promise((resolve) => {
      port1.onmessage = ({ data }: MessageEvent<Reply>) => {
        port1.close()
        resolve(data)
      }
      this.#send(request, [port2])
    })
  }
}

export const engine = new EngineClient()
