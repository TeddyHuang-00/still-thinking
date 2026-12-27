/**
 * Runs the engine away from the interface, and owns the save.
 *
 * Only one tab may play at a time, or two copies of the game would overwrite each
 * other's progress. A Web Lock decides which.
 */
import init, { Engine, saveVersion } from './pkg/engine'
import type { Action, ExportReply, ImportReply, Request, SaveProblem, Update } from './protocol'
import { Storage } from './storage'
import { upToDate } from './upToDate'

/** Long enough for a reloading tab to let go of the lock. */
const LOCK_PATIENCE_MS = 1500
const TICK_MS = 100
/** Every move is saved at once. This is for what the bots do in between. */
const SAVE_EVERY_MS = 10_000
/** Statistics are long, and nobody reads them faster. */
const COUNT_EVERY_MS = 1000

let engine: Engine | undefined
let storage: Storage | undefined
let savedAt = 0
/** Wakes up for the next move of a snake that is being watched. */
let step: ReturnType<typeof setTimeout> | undefined
let watched = false
/** When statistics were sent last, if anybody is reading them. */
let countedAt: number | undefined

const post = (update: Update) => self.postMessage(update)

function randomSeed(): bigint {
  return crypto.getRandomValues(new BigUint64Array(1))[0]!
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Reads a save of any version. Throws a {@link SaveProblem}. */
async function load(text: string): Promise<Engine> {
  let current: string
  try {
    current = await upToDate(text, saveVersion())
  } catch (error) {
    console.warn(messageOf(error))
    throw new Error('damaged' satisfies SaveProblem)
  }
  return Engine.load(current)
}

const problemOf = (error: unknown) => messageOf(error) as SaveProblem

function use(next: Engine) {
  engine?.free()
  engine = next
  pass()
  show(true)
  save()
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
  if (snake) post({ type: 'snake', snake })
}

function show(anew = false) {
  if (engine) post({ type: 'view', view: engine.view(), anew })
}

function count() {
  if (!engine) return
  countedAt = Date.now()
  post({ type: 'records', records: engine.records() })
}

function save() {
  if (!engine) return
  savedAt = Date.now()
  storage?.write(engine.save()).catch(() => {
    storage = undefined
    post({ type: 'notSaving' })
  })
}

function tick() {
  if (!engine) return
  pass()
  show()
  if (Date.now() - savedAt > SAVE_EVERY_MS) save()
  if (countedAt !== undefined && Date.now() - countedAt > COUNT_EVERY_MS) count()
}

async function open() {
  let text: string | undefined
  try {
    storage = await Storage.open()
    text = await storage.read()
  } catch {
    storage = undefined
    post({ type: 'notSaving' })
  }
  if (text === undefined) {
    use(new Engine(randomSeed()))
    return
  }
  try {
    use(await load(text))
  } catch (error) {
    post({ type: 'unreadable', problem: problemOf(error), text: btoa(text) })
  }
}

function claim(options: LockOptions) {
  const held = navigator.locks.request('still-thinking', options, async () => {
    await open()
    // Hold the lock for as long as this tab lives.
    await new Promise(() => {})
  })
  // Rejected if another tab has the game open, or takes it over later.
  held.catch(() => {
    engine?.free()
    engine = undefined
    storage = undefined
    post({ type: 'elsewhere' })
  })
}

async function importSave(text: string): Promise<ImportReply> {
  let save: string
  try {
    save = atob(text.trim())
  } catch {
    return { problem: 'notASave' }
  }
  try {
    use(await load(save))
    return {}
  } catch (error) {
    return { problem: problemOf(error) }
  }
}

function act(action: Action) {
  try {
    engine?.act(JSON.stringify(action))
  } catch (error) {
    // A trap means the engine is broken. Anything else is a refused move, such
    // as a click on a square that the newest board no longer has.
    if (error instanceof WebAssembly.RuntimeError) throw error
    console.warn(messageOf(error))
  }
  waitForStep()
  show()
  save()
}

function handle({ data, ports }: MessageEvent<Request>) {
  switch (data.type) {
    case 'act':
      act(data.action)
      break
    case 'watch':
      watched = data.on
      waitForStep()
      break
    case 'count':
      countedAt = undefined
      if (data.on) count()
      break
    case 'takeOver':
      claim({ steal: true })
      break
    case 'startOver':
      use(new Engine(randomSeed()))
      break
    case 'export':
      ports[0]?.postMessage({ text: btoa(engine?.save() ?? '') } satisfies ExportReply)
      break
    case 'import':
      importSave(data.text).then((reply) => ports[0]?.postMessage(reply))
      break
  }
}

// Errors in promises don't reach the page by themselves.
self.onunhandledrejection = () => post({ type: 'crashed' })
setInterval(tick, TICK_MS)

const ready = init()
self.onmessage = (message: MessageEvent<Request>) => ready.then(() => handle(message))
ready.then(() => claim({ signal: AbortSignal.timeout(LOCK_PATIENCE_MS) }))
