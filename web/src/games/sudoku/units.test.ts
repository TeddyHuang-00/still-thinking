import { expect, test } from 'vitest'
import { digitsIn, finished, units } from './units'

test('every cell is in one row, one column and one box', () => {
  for (const [side, part] of [
    [4, [2, 2]],
    [6, [3, 2]],
    [9, [3, 3]],
  ] as const) {
    const all = units(side, part)
    expect(all).toHaveLength(3 * side)
    for (let cell = 0; cell < side * side; cell++) {
      expect(all.filter((unit) => unit.includes(cell))).toHaveLength(3)
    }
  }
  expect(units(6, [3, 2])[12]).toEqual([0, 1, 2, 6, 7, 8])
})

test('finds what a move has finished', () => {
  const all = units(4, [2, 2])
  const before = [1, 2, 0, 4, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  const now = before.with(2, 3)
  expect(finished(before, now, all)).toEqual([0, 1, 2, 3])
  // The same cell may finish a row and a box.
  expect(finished(now.with(1, 0).with(5, 4), now.with(5, 4), all).sort()).toEqual([
    0, 1, 2, 3, 4, 5,
  ])
  expect(finished(now, now, all)).toEqual([])
})

test('reads sets of digits', () => {
  expect(digitsIn(0b1_0000_0101)).toEqual([1, 3, 9])
})

test('diagonals can count, too', () => {
  const all = units(4, [2, 2], true)
  expect(all.slice(12)).toEqual([
    [0, 5, 10, 15],
    [3, 6, 9, 12],
  ])
})
