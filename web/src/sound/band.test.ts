import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Band, MOST_MUSIC, perform } from './band'
import { sampled } from './chip'
import { compose, tempo, type Scene } from './music'
import { pieces, STEPS, type Page } from './score'

const scene = (page: Page, change: Partial<Scene> = {}): Scene => ({
  page,
  games: 7,
  agents: 24,
  generation: 1,
  turbo: false,
  calm: false,
  ...change,
})

/** A context that only notes what is played, and when. */
class Listener {
  readonly sampleRate = 48000
  readonly played: { from: number; to: number }[] = []
  readonly destination = {}
  get currentTime() {
    return Date.now() / 1000
  }
  #node() {
    const param = () => ({ value: 0, setTargetAtTime() {} })
    const names = ['gain', 'frequency', 'threshold', 'knee', 'ratio', 'attack', 'release']
    const node = Object.fromEntries(names.map((name) => [name, param()]))
    return { ...node, connect: (next: unknown) => next, disconnect() {} }
  }
  createGain = () => this.#node()
  createDynamicsCompressor = () => this.#node()
  createWaveShaper = () => this.#node()
  createBiquadFilter = () => this.#node()
  createBuffer = (_: number, length: number) => ({ length, copyToChannel() {} })
  createBufferSource = () => {
    const { played, sampleRate } = this
    return {
      ...this.#node(),
      buffer: { length: 0 },
      start(at: number) {
        played.push({ from: at, to: at + this.buffer.length / sampleRate })
      },
    }
  }
}

let listener: Listener
let band: Band
beforeEach(() => {
  vi.useFakeTimers({ now: 1e6 })
  vi.spyOn(Math, 'random').mockReturnValue(0.4)
  listener = new Listener()
  band = new Band(listener as unknown as AudioContext, scene('mines'))
  band.volume(1, 1)
})
afterEach(() => {
  band.volume(0, 0)
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** The longest time in which nothing at all began. */
function longestPause() {
  const starts = listener.played.map(({ from }) => from).sort((a, b) => a - b)
  return Math.max(...starts.slice(1).map((from, at) => from - starts[at]!))
}

test('the music goes on from one page to the next without a pause', () => {
  for (const page of Object.keys(pieces) as Page[]) {
    vi.advanceTimersByTime(7000)
    band.follow(scene(page))
  }
  vi.advanceTimersByTime(7000)
  expect(longestPause()).toBeLessThan(0.45)
})

test('whoever only looks in on a page doesn\u2019t change the tune', () => {
  const heard = (visits: boolean) => {
    vi.setSystemTime(2e6)
    const listener = new Listener()
    const band = new Band(listener as unknown as AudioContext, scene('mines'))
    band.volume(1, 1)
    for (let at = 0; at < 6; at++) {
      vi.advanceTimersByTime(2000)
      if (visits) band.follow(scene('snake'))
      vi.advanceTimersByTime(1000)
      if (visits) band.follow(scene('mines'))
    }
    band.volume(0, 0)
    return listener.played
  }
  expect(heard(true)).toEqual(heard(false))
})

test('the whole band fits in without being held back', () => {
  const RATE = 12000
  for (const page of Object.keys(pieces) as Page[]) {
    const now = scene(page, { turbo: true })
    const sixteenth = 60 / tempo(now) / 4
    const all = new Float32Array(Math.ceil((9 * STEPS + 8) * sixteenth * RATE))
    for (let bar = 0; bar < 8; bar++) {
      for (const note of compose(now, bar + 8, 1)) {
        for (const blip of perform(note, (bar * STEPS + note.step) * sixteenth, sixteenth)) {
          const from = Math.round(blip.at * RATE)
          for (const [at, sample] of sampled(blip, RATE).entries()) {
            if (from + at < all.length) all[from + at] = all[from + at]! + sample
          }
        }
      }
    }
    const peak = all.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)
    expect(MOST_MUSIC * peak, page).toBeLessThan(1)
  }
})

test('there are no gaps in the background, where timers run once a second', () => {
  vi.advanceTimersByTime(3000)
  band.leave(true)
  const left = listener.currentTime
  // The timer itself is too quick here, so look away from it.
  const ahead = () => Math.max(...listener.played.map(({ from }) => from)) - listener.currentTime
  expect(ahead()).toBeGreaterThan(1.5)
  vi.advanceTimersByTime(20_000)
  expect(ahead()).toBeGreaterThan(1.5)

  // Nothing is played twice or skipped after coming back.
  band.leave(false)
  vi.advanceTimersByTime(6000)
  const starts = [...new Set(listener.played.map(({ from }) => from))].sort((a, b) => a - b)
  const gaps = starts.slice(1).map((at, before) => at - starts[before]!)
  expect(starts.at(-1)).toBeGreaterThan(left + 24)
  expect(Math.max(...gaps)).toBeLessThan(1.5)
  expect(ahead()).toBeLessThan(1)
})
