import { expect, test } from 'vitest'
import { bits, pulse, rounded, sampled, staircase, type Wave } from './chip'
import { effects, inKey, type Effect } from './effects'

const names = Object.keys(effects) as Effect[]
/** Only the greatest moments may take their time. */
const LONG: Effect[] = ['arrival', 'retrain', 'handover', 'memory']

test('every effect can be heard, whatever its size', () => {
  for (const name of names) {
    for (const size of [1, 4, 9, 15]) {
      const blips = effects[name](size)
      expect(blips.length, name).toBeGreaterThan(0)
      for (const { at, lasts, pitch, to, loud } of blips) {
        expect(at, name).toBeGreaterThanOrEqual(0)
        expect(lasts, name).toBeGreaterThan(0)
        expect(loud, name).toBeGreaterThan(0)
        for (const high of [pitch, to ?? pitch]) {
          expect(high, name).toBeGreaterThan(20)
          expect(high, name).toBeLessThan(125)
        }
      }
      const end = Math.max(...blips.map(({ at, lasts }) => at + lasts))
      expect(end, name).toBeLessThan(LONG.includes(name) ? 4 : 1)
    }
  }
})

test('another key moves the notes but not the noise', () => {
  const [noise, tone] = inKey(
    [
      { wave: 'noise', at: 0, lasts: 1, pitch: 100, loud: 1 },
      { wave: 'square', at: 0, lasts: 1, pitch: 60, to: 72, loud: 1 },
    ],
    5,
  )
  expect(noise!.pitch).toBe(100)
  expect([tone!.pitch, tone!.to]).toEqual([65, 77])
})

/** What a loudspeaker does during one period of a wave. */
const drawn = (tones: Float32Array) =>
  Array.from({ length: 64 }, (_, at) =>
    tones.reduce((sum, tone, n) => sum + tone * Math.sin((2 * Math.PI * n * at) / 64), 0),
  )

test('a triangle is a triangle', () => {
  const wave = drawn(staircase())
  // Up for a quarter of the time, down for a half, and up again
  expect(wave[16]!).toBeGreaterThan(0.9)
  expect(wave[48]!).toBeLessThan(-0.9)
  expect(wave[8]!).toBeCloseTo(0.5, 1)
  expect(Math.max(...wave.map(Math.abs))).toBeLessThan(1.1)
})

test('a square has only every other harmonic', () => {
  const tones = pulse(1 / 2)
  expect(tones[1]!).toBeCloseTo(4 / Math.PI)
  expect(tones[2]!).toBeCloseTo(0)
})

test('noise has as many ups as downs', () => {
  const noise = bits(2 ** 15 - 1)
  expect(Math.abs(noise.reduce((sum, bit) => sum + bit, 0))).toBeLessThan(10)
})

test('nothing gets louder than a loudspeaker can play', () => {
  const curve = rounded()
  expect(Math.max(...curve)).toBeLessThan(1)
  // Quiet sounds pass as they are.
  const middle = (curve.length - 1) / 2
  expect(curve[middle]).toBeCloseTo(0)
  expect(curve[middle + 100]! / (100 / middle)).toBeCloseTo(2, 1)
})

test('a sound begins and ends in silence', () => {
  const loudest = (samples: Float32Array) => Math.max(...samples.map(Math.abs))
  for (const wave of ['thin', 'quarter', 'square', 'triangle', 'noise'] as Wave[]) {
    for (const [pitch, to] of [
      [40, 40],
      [72, 60],
      [84, 96],
    ] as const) {
      for (const lasts of [0.01, 0.1, 0.8]) {
        const samples = sampled({ wave, lasts, pitch, to, loud: 1, trembles: true }, 48000)
        expect(samples.every(Number.isFinite)).toBe(true)
        expect(loudest(samples)).toBeLessThan(1.25)
        expect(loudest(samples.subarray(0, 10))).toBeLessThan(0.06)
        expect(loudest(samples.subarray(-10))).toBeLessThan(0.01)
      }
    }
  }
})

test('a note is as high as it says, at any sampling rate', () => {
  for (const rate of [44100, 48000, 96000]) {
    const samples = sampled({ wave: 'triangle', lasts: 1, pitch: 69, loud: 1 }, rate)
    const whole = Array.from(samples.subarray(0, rate))
    const ups = whole.filter((sample, at) => at > 0 && whole[at - 1]! < 0 && sample >= 0)
    expect(Math.abs(ups.length - 440)).toBeLessThanOrEqual(1)
  }
})
