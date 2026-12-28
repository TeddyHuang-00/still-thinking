import { expect, test } from 'vitest'
import { ticks } from './ticks'

test('an axis has a few round numbers around all values', () => {
  expect(ticks(0, 8.7)).toEqual([0, 2.5, 5, 7.5, 10])
  expect(ticks(0, 100)).toEqual([0, 25, 50, 75, 100])
  expect(ticks(-3, 5)).toEqual([-4, -2, 0, 2, 4, 6])
})

test('any size of number will do', () => {
  for (const high of [1e-3, 1, 7e5, 8.9e88]) {
    const all = ticks(0, high)
    expect(all.length).toBeLessThanOrEqual(6)
    expect(all.at(-1)!).toBeGreaterThanOrEqual(high * 0.999)
  }
})

test('there is an axis even without any income', () => {
  expect(ticks(0, 0)).toEqual([0, 1])
  expect(ticks(0, Infinity)).toEqual([0, 1])
})
