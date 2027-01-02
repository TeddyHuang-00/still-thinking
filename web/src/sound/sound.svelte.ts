/**
 * Whether and how loud the game sounds. Browsers allow sound only after the player has
 * touched something, so the band is fetched then, and the page loads without it.
 */
import { engine } from '../engine/client.svelte'
import { local } from '../preferences'
import { isSparing } from '../sparing'
import type { Band } from './band'
import type { Effect } from './effects'
import type { Scene } from './music'

const STORAGE_KEY = 'still-thinking:sound'
/** The music calms down after this much time without a touch. */
const CALM_AFTER_MS = 90_000
const FADE_MS = 400
const FETCH_AFTER_MS = 1000
/** Long enough for everything to fade before the clock stops. */
const LEAVE_MS = 120
/** What didn't arrive is asked for again, but not with every touch. */
const RETRY_AFTER_MS = 30_000
/** A clock that stood still for this long has stopped. */
const STUCK_AFTER_MS = 500

interface Volumes {
  on: boolean
  /** From 0 to 1. */
  music: number
  effects: number
  /** Whether the music goes on while the player is in another tab. */
  background: boolean
}

const usual: Volumes = { on: true, music: 0.45, effects: 0.7, background: false }

function remembered(): Volumes {
  try {
    const saved: unknown = JSON.parse(local.get(STORAGE_KEY) ?? '{}')
    const { on, music, effects, background } = { ...usual, ...(saved as Partial<Volumes>) }
    const volume = (level: unknown, otherwise: number) =>
      typeof level === 'number' && level >= 0 && level <= 1 ? level : otherwise
    return {
      on: on !== false,
      music: volume(music, usual.music),
      effects: volume(effects, usual.effects),
      background: background === true,
    }
  } catch {
    return usual
  }
}

const fetchBand = () => import('./band')

class Sound {
  volumes = $state.raw(remembered())
  /** A device that could not be opened can be tried again from the sound controls. */
  #blocked = $state(false)
  /** Whether nothing is heard at all. */
  muted = $derived(
    this.#blocked || !this.volumes.on || this.volumes.music + this.volumes.effects === 0,
  )
  calm = $state(false)
  #context?: AudioContext
  #band?: Band
  #scene?: Scene
  #fetched?: (scene: Scene) => Band
  #fetching = false
  /** When somebody last touched something, and what the clock of the sound said. */
  #heard = { at: 0, clock: -1 }
  #movedAt = 0
  #rest?: ReturnType<typeof setTimeout>
  #sleep?: ReturnType<typeof setTimeout>
  #leave?: ReturnType<typeof setTimeout>

  /** Listens for the first touch, and for whatever happens in the game. */
  start() {
    // Phones count a touch only once the finger is up again, and some only count `touchend`.
    for (const kind of ['pointerup', 'touchend', 'keydown', 'click'] as const) {
      addEventListener(kind, () => this.#stir(), { capture: true, passive: true })
    }
    addEventListener('click', (event) => this.#click(event))
    document.addEventListener('visibilitychange', () => this.#rouse())
    // Warm up for the first touch only if the connection can spare it.
    setTimeout(() => {
      if (!this.muted && !this.#fetching && !isSparing()) void fetchBand().catch(() => {})
    }, FETCH_AFTER_MS)
    engine.onact.push(() => (this.#movedAt = performance.now()))
    engine.onchange.add((before, after) => {
      if (this.#heeded) this.#band?.hear(before, after, performance.now() - this.#movedAt)
    })
  }

  /** Tells the band what to play for. Without a game there is no music. */
  follow(scene: Scene | undefined) {
    this.#scene = scene
    this.#rouse()
    if (!scene) return
    if (this.#band) this.#band.follow(scene)
    else this.#gather()
  }

  play(effect: Effect, size?: number) {
    if (this.#heeded) this.#band?.play(effect, size)
  }

  /** Whether effects make sense. In the background, they would come out of nowhere. */
  get #heeded() {
    return !this.muted && !document.hidden
  }

  set(change: Partial<Volumes>) {
    this.#blocked = false
    this.volumes = { ...this.volumes, ...change }
    local.set(STORAGE_KEY, JSON.stringify(this.volumes))
    this.#wake()
    this.#tune()
  }

  /** Switches everything off, or on again. */
  toggle() {
    const { music, effects } = this.volumes
    if (!this.muted) return this.set({ on: false })
    // Somebody who has turned both down to nothing still wants to hear something.
    this.set(
      music + effects === 0 ? { ...usual, background: this.volumes.background } : { on: true },
    )
    this.play('hello')
  }

  #wake() {
    if (this.muted) return
    if (!this.#context) {
      try {
        // The shortest delay leaves no time to spare, and a busy phone would crackle.
        this.#context = new AudioContext({ latencyHint: 'balanced' })
      } catch {
        // Keep the player's volume settings, and don't try again with every move.
        this.#blocked = true
        return
      }
    }
    this.#fetch(this.#context)
    this.#revive(this.#context)
    this.#rouse()
  }

  #fetch(context: AudioContext) {
    if (this.#fetching) return
    this.#fetching = true
    fetchBand().then(
      ({ Band }) => {
        this.#fetched = (scene) => new Band(context, scene)
        this.#gather()
      },
      // The game goes on without.
      () => setTimeout(() => (this.#fetching = false), RETRY_AFTER_MS),
    )
  }

  /** After a call or an alarm, phones may say that the sound is on when it isn't. */
  #revive(context: AudioContext) {
    const [at, clock] = [performance.now(), context.currentTime]
    if (at - this.#heard.at < STUCK_AFTER_MS) return
    const stuck = context.state === 'running' && clock === this.#heard.clock
    this.#heard = { at, clock }
    if (stuck) {
      context
        .suspend()
        .then(() => this.#rouse())
        .catch(() => {})
    }
  }

  /** The band begins once it is there, and there is something to play for. */
  #gather() {
    if (this.#band || !this.#scene) return
    this.#band = this.#fetched?.(this.#scene)
    this.#tune()
  }

  #tune() {
    const { on, music, effects } = this.volumes
    this.#band?.volume(on ? music : 0, on ? effects : 0)
    clearTimeout(this.#sleep)
    // Nobody pays for silence with their battery.
    this.#sleep = setTimeout(() => this.#rouse(), FADE_MS)
  }

  /** Sounds only while there is something to hear, and somebody to hear it. */
  #rouse() {
    const { hidden } = document
    const { background, music } = this.volumes
    const near = !hidden || (background && music > 0)
    const wanted = Boolean(!this.muted && near && this.#scene)
    clearTimeout(this.#leave)
    this.#band?.leave(hidden)
    this.#band?.fade(!wanted)
    if (wanted) this.#context?.resume().catch(() => {})
    else {
      const stop = () => this.#context?.suspend().catch(() => {})
      this.#leave = setTimeout(stop, LEAVE_MS)
    }
  }

  /** Somebody is there. */
  #stir() {
    this.calm = false
    clearTimeout(this.#rest)
    this.#rest = setTimeout(() => (this.calm = true), CALM_AFTER_MS)
    this.#wake()
  }

  /** Buttons tick. What they do is heard on top of it. */
  #click({ target }: MouseEvent) {
    const button = (target as Element).closest?.('button, input, a, summary')
    if (!button || button.matches('[data-cell], [data-peg]')) return
    this.play(button.getAttribute('aria-disabled') === 'true' ? 'no' : 'tick')
  }
}

export const sound = new Sound()
