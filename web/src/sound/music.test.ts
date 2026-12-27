import { describe, expect, test } from 'vitest'
import {
  compose,
  crowd,
  disk,
  fit,
  PIECE,
  spread,
  STEPS,
  styles,
  tempo,
  type Page,
  type Scene,
} from './music'
import { keyOf } from './scale'

const pages = Object.keys(styles) as Page[]
const scene = (change: Partial<Scene> = {}): Scene => ({
  page: 'mines',
  games: 7,
  agents: 6,
  generation: 1,
  turbo: false,
  calm: false,
  ...change,
})
const bars = Array.from({ length: PIECE * 2 }, (_, bar) => bar)
const voices = (scene: Scene) =>
  new Set(bars.flatMap((bar) => compose(scene, bar, 1).map(({ voice }) => voice)))

describe.each(pages)('the music for %s', (page) => {
  test('stays in its key and within what small speakers can play', () => {
    for (const generation of [1, 2, 5]) {
      const white = [0, 2, 4, 5, 7, 9, 11].map((note) => (note + keyOf(generation) + 12) % 12)
      for (const bar of bars) {
        for (const { voice, pitch, step, steps, loud } of compose(
          scene({ page, generation }),
          bar,
          bar % 3,
        )) {
          expect(step).toBeGreaterThanOrEqual(0)
          expect(step).toBeLessThan(STEPS + 3)
          expect(steps).toBeGreaterThan(0)
          expect(loud).toBeGreaterThan(0)
          expect(loud).toBeLessThanOrEqual(1)
          if (['kick', 'snare', 'hat'].includes(voice)) continue
          expect(white).toContain(pitch % 12)
          expect(pitch).toBeGreaterThan(36)
          expect(pitch).toBeLessThan(108)
        }
      }
    }
  })

  test('has a tune that comes back, and then another one', () => {
    const tune = (bar: number) =>
      compose(scene({ page }), bar, 1).filter(({ voice }) => voice === 'lead')
    expect(tune(8)).toEqual(tune(0))
    expect([0, 1, 2, 3].flatMap((bar) => tune(PIECE + bar))).not.toEqual([0, 1, 2, 3].flatMap(tune))
    // The band plays the last quarter without it.
    expect(tune(PIECE - 4)).toEqual([])
  })

  test('ends with three equal notes', () => {
    const last = compose(scene({ page, games: 1 }), 7, 1).filter(
      ({ voice, step }) => voice === 'lead' && step >= 8,
    )
    expect(last).toHaveLength(3)
    expect(new Set(last.map(({ pitch }) => pitch)).size).toBe(1)
  })
})

test('the band grows with every game', () => {
  let last = 0
  for (let games = 1; games <= 7; games++) {
    const now = voices(scene({ games })).size
    expect(now).toBeGreaterThanOrEqual(last)
    last = now
  }
  expect(voices(scene({ games: 1, agents: 0 }))).toEqual(new Set(['lead', 'bass']))
  expect(last).toBe(10)
})

test('every agent plays a note, up to a full bar', () => {
  const played = (agents: number) =>
    compose(scene({ agents }), 0, 1).filter(({ voice }) => voice === 'pattern').length
  expect([0, 1, 5, 8].map(played)).toEqual([0, 1, 5, 8])
  expect(played(9)).toBeGreaterThanOrEqual(8)
  expect(crowd(1000)).toBe(STEPS)
  expect(spread(4)).toEqual([0, 4, 8, 12])
})

test('a turbo is faster and fuller, and a pause is calm', () => {
  expect(tempo(scene({ turbo: true }))).toBeGreaterThan(tempo(scene()))
  const notes = (change: Partial<Scene>) => compose(scene(change), 0, 1).length
  expect(notes({ turbo: true })).toBeGreaterThan(notes({}))
  expect(notes({ calm: true })).toBeLessThan(notes({}))
})

test('disks move in the order that solves a tower', () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8].map(disk)).toEqual([1, 2, 1, 3, 1, 2, 1, 4])
})

test('any note has a neighbour in any chord', () => {
  for (let chord = 0; chord < 7; chord++) {
    for (let at = -9; at < 9; at++) {
      expect(Math.abs(fit(at, chord) - at)).toBeLessThanOrEqual(1)
    }
  }
})
