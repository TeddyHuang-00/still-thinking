import { expect, test } from 'vitest'
import { above, beside, missing, outline } from './squares'

test('longer clues need more room', () => {
  expect(beside([[1, 1], [10]])).toBeCloseTo(0.24 * 3 + 0.36 * 2)
  expect(beside([[10, 1]])).toBeCloseTo(0.24 * 3 + 0.36 * 3)
  expect(beside([null])).toBeCloseTo(0.24 * 2 + 0.36)
  expect(above([[1], [1, 2, 3], null])).toBeCloseTo(0.24 + 1.8)
})

test('ink is counted from the clues', () => {
  expect(missing([[1, 1], [], [1], [1]], '#...')).toBe(1)
  expect(missing([[], []], '.')).toBe(0)
  expect(missing([null, [1], [2], []], '#...')).toBe(1)
  expect(missing([null, [1], [2], null], '#...')).toBeUndefined()
})

test('neighbouring squares of a picture are drawn as one', () => {
  expect(outline('##.#')).toBe('M0 0h2v1h-2zM1 1h1v1h-1z')
  expect(outline('....')).toBe('')
})
