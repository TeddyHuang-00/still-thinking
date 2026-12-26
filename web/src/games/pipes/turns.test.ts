import { describe, expect, test } from 'vitest'
import { beside, between, met, pipe, turned } from './turns'

describe('between', () => {
  test('takes the short way round', () => {
    expect(between(1, 1)).toBe(0)
    expect(between(1, 2)).toBe(1)
    expect(between(1, 8)).toBe(-1)
    expect(between(3, 12)).toBe(2)
    expect(between(3, 12, true)).toBe(-2)
  })

  test('a straight pipe turns the way that the player asked for', () => {
    expect(between(5, 10)).toBe(1)
    expect(between(5, 10, true)).toBe(-1)
  })

  test('agrees with turning by hand', () => {
    for (let ends = 1; ends < 15; ends++) {
      expect(between(ends, turned(ends))).toBe(1)
      expect(between(ends, turned(turned(turned(ends))), true)).toBe(-1)
    }
  })
})

test('nothing lies beyond the edges', () => {
  expect([0, 1, 2, 3].map((side) => beside(4, side, 3, 9))).toEqual([1, 5, 7, 3])
  expect([0, 1, 2, 3].map((side) => beside(2, side, 3, 9))).toEqual([undefined, undefined, 5, 1])
})

test('a rubber piece finds the pipes that lead to it', () => {
  // In the middle of three by three, with pipes from above and from the left.
  const tiles = [0, 4, 0, 2, 0, 2, 0, 4, 0]
  expect(met(tiles, 4, 3)).toBe(1 + 8)
})

test('pipes are drawn in as few strokes as possible', () => {
  expect(pipe(1)).toBe('M5 0L5 5')
  expect(pipe(5)).toBe('M5 0L5 10')
  expect(pipe(3)).toBe('M5 0Q5 5 10 5')
  expect(pipe(9)).toBe('M5 0Q5 5 0 5')
  expect(pipe(14)).toBe('M10 5L0 5M5 10L5 5')
  expect(pipe(15)).toBe('M5 0L5 10M10 5L0 5')
})

test('the left and right edges can touch', () => {
  expect(beside(3, 1, 4, 12)).toBeUndefined()
  expect(beside(3, 1, 4, 12, true)).toBe(0)
  expect(beside(4, 3, 4, 12, true)).toBe(7)
  expect(beside(1, 0, 4, 12, true)).toBeUndefined()
  expect(beside(9, 2, 4, 12, true)).toBeUndefined()
})
