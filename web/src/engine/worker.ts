/**
 * Runs the engine away from the interface, and owns the save.
 *
 * Only one tab may play at a time, or two copies of the game would overwrite each
 * other's progress. A Web Lock decides which.
 */
import { Copy } from './copy'
import { pack, problemOf, unpack } from './pack'
import type {
  Action,
  ExportReply,
  ImportReply,
  Inactive,
  PreviewReply,
  Progress,
  Request,
  SaveProblem,
  Update,
  View,
} from './protocol'
import init, { Engine, saveVersion } from './pkg/engine'
import { Storage } from './storage'
import { Unreachable, upToDate } from '../releases/steps'

/** Long enough for a reloading tab to let go of the lock. */
const LOCK_PATIENCE_MS = 1500
const TICK_MS = 100
/** Every move is saved at once. This is for what the bots do in between. */
const SAVE_EVERY_MS = 10_000
/** Files are for when the browser forgets everything, which doesn't happen often. */
const COPY_EVERY_MS = 30_000
/** Statistics are long, and nobody reads them faster. */
const COUNT_EVERY_MS = 1000
/** For a page that nobody sees. */
const SHOW_HIDDEN_EVERY_MS = 1000

/** A new lifetime on every takeover. Work started in an older one must never publish a game. */
let owner: AbortController | undefined
let elsewhere = false
let engine: Engine | undefined
let storage: Storage | undefined
let copy: Copy | undefined
/** Whether the last save has arrived. */
let saving = true
let savedAt = 0
let copiedAt = 0
/** Wakes up for the next move of a snake that is being watched. */
let step: ReturnType<typeof setTimeout> | undefined
let watched = false
/** When statistics were sent last, if anybody is reading them. */
let countedAt: number | undefined
/** Whether the page can be seen, and when it last heard of anything. */
let hidden = false
let desk: Extract<Request, { type: 'attend' }>['board'] = null
let hasNoHelp = false
let shownAt = 0
/** Each part of the view as the page knows it. */
let known: Partial<Record<keyof View, string>> = {}

const post = (update: Update) => self.postMessage(update)

function randomSeed(): bigint {
  return crypto.getRandomValues(new BigUint64Array(1))[0]!
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Reads a save of any version. Throws a {@link SaveProblem}, or {@link Unreachable}. */
async function load(text: string): Promise<Engine> {
  let current: string
  try {
    current = await upToDate(text, saveVersion())
  } catch (error) {
    console.warn(messageOf(error))
    if (error instanceof Unreachable) throw error
    throw new Error('damaged' satisfies SaveProblem)
  }
  return Engine.load(current)
}

function use(next: Engine) {
  engine?.free()
  engine = next
  attend()
  pass()
  show(true)
  if (countedAt !== undefined) count()
  save()
}

/** Update the rules without reporting a player move or making a sound. */
function attend() {
  const action: Action = { attend: { board: hidden ? null : desk } }
  engine?.act(JSON.stringify(action))
}

/** Lets the bots catch up with the clock. */
function pass() {
  const absence = engine?.advance(Date.now())
  if (absence) post({ type: 'absence', absence })
  waitForStep()
}

/** Ticks are too far apart, and too irregular, for a snake to move with them. */
function waitForStep() {
  clearTimeout(step)
  const wait = watched ? engine?.nextStep() : undefined
  if (wait !== undefined) step = setTimeout(showStep, wait)
}

function showStep() {
  pass()
  const snake = engine?.snake()
  if (!snake) return
  known.snake = JSON.stringify(snake)
  post({ type: 'snake', snake })
}

/** Sends what the page doesn't know yet, since most of the view stays as it is. */
function show(anew = false, played?: Action) {
  if (!engine) return
  shownAt = Date.now()
  if (anew) known = {}
  const view = engine.view()
  const { games, password, reversi, life } = view.controls.noHelp
  hasNoHelp = games.some(Boolean) || password || reversi || life
  const parts: Partial<View> = {}
  // Games may close again, so parts that are gone count as well.
  for (const key of new Set([...Object.keys(view), ...Object.keys(known)]) as Set<keyof View>) {
    const now = JSON.stringify(view[key])
    if (now === known[key]) continue
    known[key] = now
    Object.assign(parts, { [key]: view[key] })
  }
  if (anew || played || Object.keys(parts).length > 0) post({ type: 'view', parts, anew, played })
}

function count() {
  if (!engine) return
  countedAt = Date.now()
  post({ type: 'records', records: engine.records() })
}

function save() {
  if (!engine) return
  savedAt = Date.now()
  // The next save is another try, so that nothing is lost for longer than it has to be.
  const here = storage
  here?.write(engine.save()).then(
    () => here === storage && tellSaving(true),
    () => here === storage && tellSaving(false),
  )
}

function tellSaving(on: boolean) {
  if (on === saving) return
  saving = on
  post({ type: 'saving', on })
}

function tick() {
  if (!engine) return
  pass()
  if (!hidden || Date.now() - shownAt > SHOW_HIDDEN_EVERY_MS) show()
  if (Date.now() - savedAt > SAVE_EVERY_MS) save()
  if (Date.now() - copiedAt > COPY_EVERY_MS) refresh()
  if (countedAt !== undefined && Date.now() - countedAt > COUNT_EVERY_MS) count()
}

function refresh() {
  copiedAt = Date.now()
  copy?.refresh()
}

/** Compares well with another save. */
function progressOf(game: Engine): Progress {
  const { build, volume } = game.view()
  const { open, played, moves } = game.records().all
  const { clock } = JSON.parse(game.save()).game
  return {
    generation: volume?.number ?? 1,
    version: build.edition,
    parameters: build.acclaim,
    open,
    played,
    moves,
    // Even a finite clock can be outside the dates that browsers can show.
    at: typeof clock === 'number' && Number.isFinite(new Date(clock).getTime()) ? clock : null,
  }
}

async function look(save: string): Promise<Progress> {
  const other = await load(save)
  try {
    return progressOf(other)
  } finally {
    other.free()
  }
}

function watchFile(storage: Storage, signal: AbortSignal, recover: boolean) {
  copy = new Copy(
    storage,
    {
      save: () => engine?.save(),
      progress: () => engine && progressOf(engine),
      look,
      use: async (save) => {
        const before = engine
        const next = await load(save)
        if (signal.aborted || engine !== before) {
          next.free()
          throw new DOMException('Game changed', 'AbortError')
        }
        use(next)
      },
      tell: (state) => {
        if (!signal.aborted) post({ type: 'file', state })
      },
    },
    signal,
  )
  copiedAt = Date.now()
  copy.open(recover)
}

/** Opens the storage and reads the save. Phones may need more than one try. */
async function reach(signal: AbortSignal, tries = 3): Promise<string | undefined> {
  let found: Storage | undefined
  try {
    found = await Storage.open()
    const text = await found.read('current')
    signal.throwIfAborted()
    // Save the new board only after the old backup is safe. Even if the
    // player reloads before the file opens, it must still be read first.
    if (text === undefined) {
      await found.forget('written')
      signal.throwIfAborted()
    }
    storage = found
    return text
  } catch (error) {
    found?.close()
    if (
      tries <= 1 ||
      signal.aborted ||
      (error instanceof DOMException && error.name === 'SecurityError')
    )
      throw error
    await new Promise((resolve) => setTimeout(resolve, 200))
    signal.throwIfAborted()
    return reach(signal, tries - 1)
  }
}

async function open(session: AbortController) {
  const { signal } = session
  let text: string | undefined
  try {
    text = await reach(signal)
  } catch {
    if (signal.aborted) return
    tellSaving(false)
  }
  let next: Engine | undefined
  try {
    next = text === undefined ? new Engine(randomSeed()) : await load(text)
  } catch (error) {
    if (signal.aborted) return
    if (error instanceof Unreachable) return post({ type: 'missing' })
    if (text === undefined || error instanceof WebAssembly.RuntimeError) throw error
    const raw = await pack(text)
    if (signal.aborted) return
    owner = session
    post({ type: 'unreadable', problem: problemOf(error), text: raw })
  }
  if (next) {
    if (signal.aborted) return next.free()
    owner = session
    use(next)
  }
  if (storage) watchFile(storage, signal, text === undefined)
}

function claim(options: LockOptions) {
  const session = new AbortController()
  elsewhere = false
  // A startup error must not be mistaken for a lock held in another tab.
  const start = () =>
    open(session).catch((error) => {
      if (!session.signal.aborted) post({ type: 'crashed', reason: messageOf(error) })
    })
  // Browsers have locks only for pages with a safe connection. Without them, nobody
  // notices a second tab, but the game can be played.
  if (!('locks' in navigator)) return void start()
  const held = navigator.locks.request('still-thinking', options, async () => {
    await start()
    // Keep the lock until this tab leaves or another takes over.
    if (!session.signal.aborted) {
      await new Promise<void>((resolve) =>
        session.signal.addEventListener('abort', () => resolve()),
      )
    }
  })
  // Rejected if another tab has the game open, or takes it over later.
  held.catch(() => {
    session.abort()
    owner = undefined
    elsewhere = true
    clearTimeout(step)
    watched = false
    countedAt = undefined
    known = {}
    engine?.free()
    engine = undefined
    storage?.close()
    storage = undefined
    copy = undefined
    post({ type: 'elsewhere' })
  })
}

async function preview(text: string, signal: AbortSignal): Promise<PreviewReply | Inactive> {
  const here = engine
  try {
    const there = await look(await unpack(text))
    if (signal.aborted || !here || here !== engine) return inactive
    return { here: progressOf(here), there }
  } catch (error) {
    return { problem: problemOf(error) }
  }
}

async function replace(
  request: Extract<Request, { type: 'startOver' | 'import' }>,
  signal: AbortSignal,
): Promise<ImportReply | Inactive> {
  const before = engine
  let next: Engine
  try {
    next =
      request.type === 'startOver'
        ? new Engine(randomSeed())
        : await load(await unpack(request.text))
  } catch (error) {
    if (request.type === 'startOver' || error instanceof WebAssembly.RuntimeError) throw error
    return { problem: problemOf(error) }
  }
  const current = () => !signal.aborted && engine === before
  let installed = false
  const install = () => {
    if (!current()) return
    installed = true
    use(next)
  }
  try {
    if (!current()) return inactive
    if (copy) await copy.replace(request.type, install)
    else install()
    return installed ? {} : inactive
  } catch (error) {
    if (installed) throw error
    return current() ? { problem: 'storage' } : inactive
  } finally {
    if (!installed) next.free()
  }
}

function act(action: Action) {
  if (!engine) return
  try {
    engine.act(JSON.stringify(action))
  } catch (error) {
    // A trap means the engine is broken. Anything else is a refused move, such
    // as a click on a square that the newest board no longer has.
    if (error instanceof WebAssembly.RuntimeError) throw error
    console.warn(messageOf(error))
    post({ type: 'refused', action })
    return
  }
  waitForStep()
  show(false, action)
  save()
}

const inactive: Inactive = { problem: 'inactive' }

function handle({ data, ports }: MessageEvent<Request>) {
  if (data.type === 'takeOver') {
    if (elsewhere) claim({ steal: true })
    return
  }
  if (data.type === 'attend' || data.type === 'hidden') {
    if (data.type === 'attend') desk = data.board
    else hidden = data.on
    attend()
    if (engine && hasNoHelp) {
      waitForStep()
      // Leaving a manual tower ends its hand-only run even before the next tick.
      save()
    }
    if (data.type === 'hidden' && hidden) refresh()
    if (!hidden && (hasNoHelp || data.type === 'hidden')) show()
    return
  }
  // A damaged save can still be replaced. A locked tab cannot even do that.
  if (!owner || (!engine && data.type !== 'startOver')) {
    ports[0]?.postMessage(inactive)
    return
  }
  const { signal } = owner
  switch (data.type) {
    case 'act':
      act(data.action)
      break
    case 'watch':
      watched = data.on
      waitForStep()
      break
    case 'snapshot':
      ports[0]?.postMessage(engine!.records())
      break
    case 'count':
      countedAt = undefined
      if (data.on) count()
      break
    case 'export':
      pack(engine!.save()).then((text) =>
        ports[0]?.postMessage(signal.aborted ? inactive : ({ text } satisfies ExportReply)),
      )
      break
    case 'preview':
      preview(data.text, signal).then((reply) => ports[0]?.postMessage(reply))
      break
    case 'startOver':
    case 'import':
      replace(data, signal).then((reply) => ports[0]?.postMessage(reply))
      break
    case 'link':
      copy?.link(data.handle)
      break
    case 'unlink':
      copy?.unlink()
      break
    case 'settle':
      copy?.settle(data.keep)
      break
  }
}

// Errors in promises don't reach the page by themselves.
self.onunhandledrejection = ({ reason }) => post({ type: 'crashed', reason: messageOf(reason) })
setInterval(tick, TICK_MS)

// What is on its way gets lost if the device changes its network, but only once.
const ready = init()
  .catch(() => init())
  .then(
    () => {
      claim({ signal: AbortSignal.timeout(LOCK_PATIENCE_MS) })
      return true
    },
    () => {
      post({ type: 'missing' })
      return false
    },
  )
self.onmessage = (message: MessageEvent<Request>) => ready.then((ok) => ok && handle(message))
