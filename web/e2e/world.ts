/**
 * The world in which the tests take place. The game is the one that gets published, but
 * its clock moves only when a test says so, its dice always fall the same way, and its
 * loudspeaker needs no sound card. So whatever fails here fails every time.
 */
import type { BrowserContext, Page, Request as PageRequest } from '@playwright/test'

/** When every test begins: at noon on a Wednesday. */
export const NOW = Date.UTC(2026, 5, 3, 12)

interface Rules {
  now: number
  /** Whether time waits for the test. */
  held: boolean
  /** The shortest timers of the page that wait as well, in milliseconds. */
  least: number
  /** How long the page and the engine wait for each other's messages, in real milliseconds. */
  far: number
}

interface World {
  now: number
  /** A timer that nobody holds. */
  real: typeof setTimeout
  /** How much time a test has let pass. */
  passed: number
  /** Lets time pass, and calls whatever is due. After a leap, that happens only once. */
  pass: (ms: number, leap?: boolean) => Promise<void>
}

declare global {
  interface Window {
    /** Lets time pass, and answers once the engine has shown and stored everything. */
    pass: (ms: number, leap?: boolean) => Promise<void>
    /** Gives the engine another save. */
    hand: (save: string) => Promise<void>
    /** The next frame that the browser really draws. */
    frame: () => Promise<unknown>
    /** Keeps the page from drawing anything new, or lets it go on. */
    halt: (on: boolean) => void
  }
}

/**
 * Decides dice and dates, and holds every timer that takes at least so many milliseconds.
 * Runs in the page as well as in the engine.
 */
function tame({ now, held }: Rules, least: number): World {
  /** Lets everything happen that waits for its turn. */
  const turn = () =>
    new Promise<void>((resolve) => {
      const { port1, port2 } = new MessageChannel()
      port1.onmessage = () => {
        port1.close()
        resolve()
      }
      port2.postMessage(undefined)
    })
  const real = globalThis.setTimeout.bind(globalThis)
  const world: World = { now, real, passed: 0, pass: async () => {} }
  if (!held) return world

  let state = 1
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
  Math.random = random
  crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
    if (array) {
      const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
      for (let at = 0; at < bytes.length; at++) bytes[at] = random() * 256
    }
    return array
  }
  const Actual = Date
  globalThis.Date = new Proxy(Actual, {
    construct: (_, parts: []) => (parts.length > 0 ? new Actual(...parts) : new Actual(world.now)),
    get: (_, key) => (key === 'now' ? () => world.now : Reflect.get(Actual, key)),
  })
  const read = performance.now.bind(performance)
  performance.now = () => read() + world.passed

  interface Alarm {
    at: number
    every?: number
    ring: () => void
  }
  const alarms = new Map<number, Alarm>()
  // Far from the numbers that browsers give out.
  let last = 1e9
  const own = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    setInterval: globalThis.setInterval.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  }
  const set = (kind: 'setTimeout' | 'setInterval') =>
    ((ring: (...given: unknown[]) => void, ms = 0, ...given: unknown[]) => {
      if (ms < least) return own[kind](ring, ms, ...given)
      const every = Math.max(ms, 1)
      alarms.set(++last, {
        at: world.now + every,
        every: kind === 'setInterval' ? every : undefined,
        ring: () => ring(...given),
      })
      return last
    }) as typeof setTimeout
  const clear = (id?: number) => {
    if (!alarms.delete(id ?? 0)) own.clearTimeout(id)
  }
  Object.assign(globalThis, {
    setTimeout: set('setTimeout'),
    setInterval: set('setInterval'),
    clearTimeout: clear,
    clearInterval: clear,
  })
  AbortSignal.timeout = (ms) => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(new DOMException('Too late', 'TimeoutError')), ms)
    return controller.signal
  }

  const move = (now: number) => {
    world.passed += now - world.now
    world.now = now
  }
  world.pass = async (ms, leap) => {
    const end = world.now + ms
    if (leap) move(end)
    for (;;) {
      const [due] = [...alarms].sort(([a, one], [b, other]) => one.at - other.at || a - b)
      if (!due || due[1].at > end) break
      const [id, alarm] = due
      move(Math.max(world.now, alarm.at))
      if (alarm.every) alarm.at = (leap ? end : alarm.at) + alarm.every
      else alarms.delete(id)
      alarm.ring()
      await turn()
    }
    move(end)
    await turn()
  }
  return world
}

/** Listens to the test from inside of the engine, before the engine itself does. */
function obey(world: World) {
  let storing = 0
  const { transaction } = IDBDatabase.prototype
  IDBDatabase.prototype.transaction = function (...given) {
    const begun = transaction.apply(this, given)
    storing++
    const end = () => storing--
    begun.addEventListener('complete', end)
    begun.addEventListener('abort', end)
    return begun
  }
  const pass = async (ms: number, leap?: boolean) => {
    await world.pass(ms, leap)
    // What waits to be stored begins as soon as the one before is through.
    for (let quiet = 0; quiet < 3; quiet = storing > 0 ? 0 : quiet + 1) await world.pass(0)
  }
  let passing = Promise.resolve()
  type Order = { pass?: number; leap?: boolean; id: number } | null
  addEventListener('message', (event: MessageEvent<Order>) => {
    const { pass: ms, leap, id } = event.data ?? {}
    if (ms === undefined) return
    event.stopImmediatePropagation()
    passing = passing.then(() => pass(ms, leap)).then(() => self.postMessage({ passed: id }))
  })
}

/** Puts every engine that the page starts into this world, and gives tests a way to it. */
function surround(world: World, rules: Rules, before: string) {
  const own = (text: string) => URL.createObjectURL(new Blob([text], { type: 'text/javascript' }))
  let engine: Worker | undefined
  let last = 0
  const waiting = new Map<number, () => void>()
  const Actual = Worker
  window.Worker = class extends Actual {
    constructor(url: string | URL, options?: WorkerOptions) {
      const first = own(before.replace('RULES', JSON.stringify({ ...rules, now: world.now })))
      const both = [first, new URL(url, document.baseURI)].map((it) => `import '${it}'`)
      super(own(both.join('\n')), options)
      engine = this
      const arrived = new WeakSet<Event>()
      this.addEventListener('message', (event) => {
        if (!rules.far || arrived.has(event)) return
        event.stopImmediatePropagation()
        const later = new MessageEvent('message', { data: event.data, ports: [...event.ports] })
        arrived.add(later)
        world.real(() => this.dispatchEvent(later), rules.far)
      })
      this.addEventListener('message', (event: MessageEvent<{ passed?: number } | null>) => {
        const id = event.data?.passed
        if (id === undefined) return
        event.stopImmediatePropagation()
        waiting.get(id)?.()
        waiting.delete(id)
      })
    }
    override postMessage(message: unknown, more?: StructuredSerializeOptions | Transferable[]) {
      const send = () => super.postMessage(message, more as StructuredSerializeOptions)
      if (rules.far) world.real(send, rules.far)
      else send()
    }
  }
  window.pass = async (ms, leap) => {
    // While the first script is still downloading only the page has a clock.
    // A worker created later starts at world.now.
    if (engine) {
      const id = ++last
      const passed = new Promise<void>((resolve) => waiting.set(id, resolve))
      engine.postMessage({ pass: ms, leap, id })
      await passed
    }
    await world.pass(ms, leap)
    // A page that is loaded again goes on from here.
    document.cookie = `now=${world.now}; path=/`
  }
  window.hand = async (save) => {
    if (!engine) throw new Error('There is no engine')
    const { port1, port2 } = new MessageChannel()
    const reply = new Promise<{ problem?: string }>((resolve) => {
      port1.onmessage = ({ data }) => resolve(data)
    })
    engine.postMessage({ type: 'import', text: save }, [port2])
    const { problem } = await reply
    if (problem) throw new Error(`The save is ${problem}`)
  }
}

/** What only pages have. */
function furnish(world: World, { held }: Rules) {
  const frame = requestAnimationFrame.bind(window)
  /** What the page wants to do as soon as it has the time */
  let later = 0
  window.frame = async () => {
    do await new Promise(frame)
    while (later > 0)
  }
  if (!held) return
  let halted: FrameRequestCallback[] | undefined
  window.requestAnimationFrame = (draw) =>
    halted ? -halted.push(draw) : frame((now) => draw(now + world.passed))
  window.halt = (on) => {
    const waiting = halted ?? []
    halted = on ? waiting : undefined
    if (!on) for (const draw of waiting) requestAnimationFrame(draw)
  }
  // How busy the machine is decides nothing.
  window.requestIdleCallback = (run) => {
    const deadline = { didTimeout: false, timeRemaining: () => 50 }
    later++
    return setTimeout(() => {
      later--
      run(deadline)
    }) as unknown as number
  }
  /** Its clock is the one of the page. All that goes into it is real. */
  const Actual = OfflineAudioContext
  window.AudioContext = class extends Actual {
    constructor() {
      super(2, 1, 48_000)
      const own = { on: false, played: 0, since: 0 }
      const time = () => own.played + (own.on ? (performance.now() - own.since) / 1000 : 0)
      const turn = (on: boolean) => {
        if (on !== own.on) Object.assign(own, { played: time(), since: performance.now(), on })
      }
      // Browsers stay silent until somebody has touched the page.
      const resume = async () => turn(navigator.userActivation.hasBeenActive)
      Object.defineProperties(this, {
        currentTime: { get: time, configurable: true },
        state: { get: () => (own.on ? 'running' : 'suspended'), configurable: true },
        resume: { value: resume, configurable: true },
        suspend: { value: async () => turn(false), configurable: true, writable: true },
      })
    }
  } as unknown as typeof AudioContext
}

/**
 * Brings parts of the game late, some much later than others. No test may mind that, nor an
 * engine that takes its time, and `SLOW=1 pnpm e2e` finds those that do.
 */
const dawdle = (context: BrowserContext) =>
  context.route(/\/assets\/.*\.(js|css)$/, async (route) => {
    const letters = [...new URL(route.request().url()).pathname]
    const late = letters.reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 1500, 0)
    await new Promise((resolve) => setTimeout(resolve, late))
    await route.fallback()
  })

/** Everything that happens in these pages from now on takes place in this world. */
export async function enter(
  context: BrowserContext,
  { held, least }: Pick<Rules, 'held' | 'least'>,
) {
  traffic.set(context, new Traffic(context))
  if (process.env.SLOW) await dawdle(context)
  const now = `Number(/now=(\\d+)/.exec(document.cookie)?.[1] ?? ${NOW})`
  const before = `(${obey})((${tame})(RULES, 0))`
  await context.addInitScript({
    content: `if (location.protocol.startsWith('http')) {
      const rules = { now: ${now}, held: ${held}, least: ${least}, far: ${process.env.SLOW ? 200 : 0} }
      const world = (${tame})(rules, rules.least)
      ;(${surround})(world, rules, ${JSON.stringify(before)})
      ;(${furnish})(world, rules)
    }`,
  })
}

/** What the pages of a test have asked for, and are still waiting for. */
export class Traffic {
  #open = new Set<PageRequest>()
  #asked = 0
  /** Whether anything has been asked for or has arrived since a page was at rest. */
  #stirred = true

  constructor(context: BrowserContext) {
    const listen = (event: 'request' | 'requestfinished' | 'requestfailed') =>
      context.on(event as 'request', (request) => {
        if (request.url().endsWith('?rest')) return
        this.#stirred = true
        if (event === 'request') {
          this.#asked++
          this.#open.add(request)
        } else this.#open.delete(request)
      })
    listen('request')
    listen('requestfinished')
    listen('requestfailed')
  }

  /**
   * Waits until nothing is on its way, and nothing more is asked for because of it. The test
   * may hold back some files itself.
   */
  async rest(page: Page, but?: RegExp) {
    // Between two parts that arrive one after the other, a page seems to want nothing. So it
    // takes a second look, unless nothing can have arrived since the last time.
    for (let quiet = this.#stirred ? 0 : 1; quiet < 2;) {
      const before = this.#asked
      await page.evaluate(async () => {
        // Not every page is in this world.
        const frame = window.frame ?? (() => new Promise(requestAnimationFrame))
        for (let frames = 0; frames < 2; frames++) await frame()
      })
      // Browsers tell of requests in turn, so after this one, all others are known.
      const last = page.waitForEvent('requestfinished', (it) => it.url().endsWith('?rest'))
      await page.evaluate(() => fetch('/icon.svg?rest').then((response) => response.text()))
      await last
      const left = [...this.#open].filter((request) => !but?.test(request.url()))
      quiet = before === this.#asked && left.length === 0 ? quiet + 1 : 0
    }
    this.#stirred = false
  }
}

const traffic = new WeakMap<BrowserContext, Traffic>()

const move = (page: Page, seconds: number, leap?: boolean) =>
  page.evaluate(([ms, leap]) => window.pass(ms, leap), [seconds * 1000, leap] as const)

/**
 * Waits until the engine has answered everything that was asked of it, and the page has
 * fetched everything that it wants. What hasn't appeared by then won't appear.
 */
export async function calm(page: Page, but?: RegExp) {
  await move(page, 0)
  await traffic.get(page.context())!.rest(page, but)
}

/**
 * Lets seconds pass, and waits until the engine has shown and stored everything. Whatever
 * is still on its way arrives first, or it would miss some of that time.
 */
export async function pass(page: Page, seconds: number) {
  await calm(page)
  await move(page, seconds)
}

/** As if the device had been asleep for so many seconds. */
export async function sleep(page: Page, seconds: number) {
  await calm(page)
  await move(page, seconds, true)
}
