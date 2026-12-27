import { describe, expect, test } from 'vitest'
import {
  arriving,
  bridge,
  BRIDGE,
  compose,
  crowd,
  harmonyAt,
  leaving,
  partOf,
  tempo,
  vary,
} from './music'
import type { Scene, Voice } from './music'
import { fitted, keyOf } from './scale'
import { PART, pieces, STEPS, type Chord, type Page } from './score'

const pages = Object.keys(pieces) as Page[]
const scene = (change: Partial<Scene> = {}): Scene => ({
  page: 'mines',
  games: 7,
  agents: 6,
  generation: 1,
  turbo: false,
  calm: false,
  ...change,
})
const bars = Array.from({ length: PART * 18 }, (_, bar) => bar)
const drums: Voice[] = ['kick', 'snare', 'tom', 'hat', 'crash']
const voices = (scene: Scene) =>
  new Set(bars.flatMap((bar) => compose(scene, bar, 1).map(({ voice }) => voice)))
const lead = (scene: Scene, bar: number) =>
  compose(scene, bar, 1).filter(({ voice }) => voice === 'lead')

const inChord = (pitch: number, { root, above }: Chord) =>
  [0, ...above].includes((pitch - root + 120) % 12)
const chordAt = (chords: Chord[], step: number) => chords.findLast((chord) => chord.step <= step)!

describe.each(pages)('the piece for %s', (page) => {
  const piece = pieces[page]

  test.each(['verse', 'chorus'] as const)('has a %s that can be sung', (part) => {
    const section = piece[part]
    expect(section.bars).toHaveLength(PART)
    const tones = section.bars.flatMap(({ tones, chords }, bar) =>
      tones.map((tone) => ({
        ...tone,
        at: bar * STEPS + tone.step,
        chord: chordAt(chords, tone.step),
      })),
    )
    for (const [index, { pitch }] of tones.entries()) {
      expect(pitch).toBeGreaterThanOrEqual(64)
      expect(pitch).toBeLessThanOrEqual(84)
      const next = tones[index + 1]
      if (next) expect(Math.abs(next.pitch - pitch), 'a leap').toBeLessThanOrEqual(12)
    }
    // Where the bar leans, the tune belongs to the chord, but for a few notes that pull.
    const heavy = tones.filter(({ step }) => step === 0)
    const right = heavy.filter(({ pitch, chord }) => inChord(pitch, chord))
    expect(right.length / heavy.length).toBeGreaterThanOrEqual(0.75)
    // Nothing sounds beyond the end, where another part may come.
    const last = tones.at(-1)!
    expect(last.at + last.steps).toBeLessThanOrEqual(PART * STEPS)
  })

  test('has three equal notes that lead back to the start', () => {
    const last = piece.verse.bars.at(-1)!.tones.slice(-3)
    expect(last.map(({ step }) => step)).toEqual([8, 10, 12])
    expect(new Set(last.map(({ pitch }) => pitch)).size).toBe(1)
  })

  test('stays within what small speakers can play', () => {
    for (const change of [{ generation: 1 }, { generation: 2 }, { generation: 5 }]) {
      for (const bar of bars) {
        for (const note of [
          ...compose(scene({ page, ...change }), bar, bar % 3),
          ...bridge(scene({ page, ...change }), bar, 1),
        ]) {
          expect(Number.isInteger(note.step) && note.step >= 0).toBe(true)
          expect(note.step).toBeLessThan(STEPS + 3)
          expect(note.steps).toBeGreaterThan(0)
          expect(note.loud).toBeGreaterThan(0)
          expect(note.loud).toBeLessThanOrEqual(1)
          if (drums.includes(note.voice)) continue
          expect(note.pitch).toBeGreaterThanOrEqual(36)
          expect(note.pitch).toBeLessThan(108)
        }
      }
    }
  })

  test('keeps every voice behind the tune in its chord', () => {
    for (const bar of bars) {
      for (const { voice, step, pitch, above = [0] } of compose(scene({ page }), bar, 1)) {
        if (!['harmony', 'pattern', 'chord', 'answer'].includes(voice)) continue
        // An answer repeats the tune, which may pass through other notes.
        if (voice === 'answer' && partOf(page, 1, Math.floor(bar / PART)).part === 'rest') continue
        const chord = harmonyAt(scene({ page }), bar, step, 1)
        for (const halftones of above) expect(chord).toContain((pitch + halftones) % 12)
      }
    }
  })
})

test('newcomers hear the tune twice, and later it comes back in another order', () => {
  const form = (page: Page, round: number) =>
    Array.from({ length: 6 }, (_, at) => partOf(page, 1, round * 6 + at).part)
  expect(form('mines', 0).slice(0, 3)).toEqual(['verse', 'verse', 'chorus'])
  const later = new Set([1, 2, 3, 4, 5, 6].map((round) => form('mines', round).join()))
  expect(later.size).toBeGreaterThan(1)
  for (let at = 0; at < 200; at++) {
    // The tune never rests twice in a row.
    const rests = [at, at + 1].filter((at) => partOf('snake', 1, at).part === 'rest')
    expect(rests.length).toBeLessThan(2)
  }
})

test('a tune that comes back is varied, but its first bar never is', () => {
  const sung = (bar: number) => lead(scene({ games: 1 }), bar).map(({ pitch }) => pitch)
  expect(sung(PART)).toEqual(sung(0))
  const all = (from: number) => Array.from({ length: PART }, (_, at) => sung(from + at))
  expect(all(PART)).not.toEqual(all(0))
})

test('variations fill a bar just like what they vary', () => {
  for (const page of pages) {
    for (const { tones, chords } of pieces[page].chorus.bars) {
      const played = vary(tones, chords, () => 0)
      const time = (all: typeof tones) => all.reduce((sum, { steps }) => sum + steps, 0)
      expect(time(played)).toBe(time(tones))
      expect(played.every(({ steps }) => steps > 0)).toBe(true)
    }
  }
})

test('the band grows with every game', () => {
  let last = 0
  for (let games = 1; games <= 7; games++) {
    const now = voices(scene({ games })).size
    expect(now).toBeGreaterThanOrEqual(last)
    last = now
  }
  expect(voices(scene({ games: 1, agents: 0 }))).toEqual(new Set(['lead', 'echo', 'bass']))
  expect(last).toBe(12)
})

test('every agent adds a note, and leaves those of the others where they are', () => {
  const played = (agents: number) =>
    compose(scene({ agents }), 0, 1)
      .filter(({ voice }) => voice === 'pattern')
      .map(({ step }) => step)
  expect([0, 1, 5, 8].map((agents) => played(agents).length)).toEqual([0, 1, 5, 8])
  for (let agents = 1; agents < 12; agents++) {
    expect(played(agents + 1)).toEqual(expect.arrayContaining(played(agents)))
  }
  expect(crowd(1000)).toBe(STEPS)
})

test('a turbo is faster and fuller, and a pause is calm', () => {
  expect(tempo(scene({ turbo: true }))).toBeGreaterThan(tempo(scene()))
  const notes = (change: Partial<Scene>) => compose(scene(change), 0, 1).length
  expect(notes({ turbo: true })).toBeGreaterThan(notes({}))
  expect(notes({ calm: true })).toBeLessThan(notes({}))
})

test('a bridge climbs up to the tune that it leads to', () => {
  for (const page of pages) {
    const notes = bridge(scene({ page }), 0, 1)
    const run = notes.filter(({ voice }) => voice === 'answer').map(({ pitch }) => pitch)
    expect(run).toEqual(run.toSorted((a, b) => a - b))
    const goal = lead(scene({ page }), 0)[0]!.pitch
    expect(goal - run.at(-1)!).toBeLessThanOrEqual(2)
    expect(notes.every(({ step }) => step < BRIDGE)).toBe(true)
  }
})

test('one tune leaves before another one comes near', () => {
  const old = leaving(compose(scene(), 3, 1))
  const next = bridge(scene({ page: 'pipes' }), 0, 1)
  const last = Math.max(...old.map(({ step }) => step))
  const tuned = next.filter(({ voice }) => !drums.includes(voice))
  expect(Math.min(...tuned.map(({ step }) => step))).toBeGreaterThan(last)
  const [first, end] = [old.filter(({ step }) => step === 0), old.filter(({ step }) => step > 5)]
  const loudest = (notes: typeof old) => Math.max(...notes.map(({ loud }) => loud))
  expect(loudest(end)).toBeLessThan(0.6 * loudest(first))

  expect(arriving('lead', 0)).toBe(1)
  for (const voice of ['bass', 'pattern', 'snare'] as Voice[]) {
    expect(arriving(voice, 0)).toBeLessThan(0.75)
    expect(arriving(voice, 16)).toBeGreaterThan(arriving(voice, 0))
    expect(arriving(voice, 1000)).toBe(1)
  }
})

test('effects make way for the chord', () => {
  const chord = harmonyAt(scene({ generation: 2 }), 6, 8, 1)
  expect(chord).toEqual([7, 11, 2].map((name) => (name + keyOf(2)) % 12))
  const flat = [8, 0, 3]
  expect([64, 67, 69, 62, 74].map((pitch) => fitted(pitch, flat))).toEqual([63, 68, 68, 63, 75])
  expect(fitted(64, [])).toBe(64)
})
