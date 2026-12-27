import { expect, test } from 'vitest'
import type { ArrowView, Direction } from '../../engine/protocol'
import { closest, nextTo, obstacle, toEdge, wayOf } from './way'

const arrow = (heading: Direction, cells: number[], more: Partial<ArrowView> = {}): ArrowView => ({
  cells,
  heading,
  gone: false,
  tied: null,
  free: null,
  link: false,
  ...more,
})

/** Four by three: a bent arrow to the right, one up in its way, and one to the left. */
const board = {
  width: 4,
  height: 3,
  arrows: [arrow('right', [1, 0, 4]), arrow('up', [3, 7]), arrow('left', [8, 9])],
}

test('an arrow finds what is in its way', () => {
  expect(obstacle(0, board)).toEqual({ arrow: 1, free: 1 })
  expect(obstacle(1, board)).toBeUndefined()
  const arrows = board.arrows.map((each, at) => (at === 1 ? { ...each, gone: true } : each))
  expect(obstacle(0, { ...board, arrows })).toBeUndefined()
  const tied = board.arrows.map((each, at) => (at === 0 ? { ...each, tied: 1 } : each))
  expect(obstacle(0, { ...board, arrows: tied })).toBeUndefined()
})

test('the way leads from the tail through the head and on', () => {
  expect(toEdge(board.arrows[0]!, board)).toBe(2)
  expect(wayOf(board.arrows[0]!, 4)).toBe('M0.5 1.5L0.5 0.5L1.5 0.5')
  expect(wayOf(board.arrows[0]!, 4, 3)).toBe('M0.5 1.5L0.5 0.5L1.5 0.5L4.5 0.5')
})

test('keys move from arrow to arrow', () => {
  expect(nextTo(0, 'right', board)).toBe(1)
  expect(nextTo(0, 'down', board)).toBe(2)
  expect(nextTo(0, 'up', board)).toBe(0)
  const arrows = board.arrows.map((each, at) => ({ ...each, gone: at === 0, link: at === 2 }))
  expect(closest(0, { ...board, arrows })).toBe(2)
})
