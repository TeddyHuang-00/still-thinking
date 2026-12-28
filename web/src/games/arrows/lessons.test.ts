import { describe, expect, it } from 'vitest'
import type { Direction } from '../../engine/protocol'
import { lessons } from './lessons'
import { obstacle } from './way'

const steps: Record<Direction, number> = { up: -4, right: 1, down: 4, left: -1 }

describe.each(lessons)('the arrows on a card about the rules', ({ arrows }) => {
  const board = { width: 4, height: 4, arrows }

  it('look the way they came', () => {
    for (const { cells, heading } of arrows) expect(cells[0]! - cells[1]!).toBe(steps[heading])
  })

  it('go from cell to cell, and no two through the same', () => {
    for (const { cells } of arrows) {
      for (const [at, cell] of cells.slice(1).entries()) {
        const [x, y] = [cell % 4, Math.floor(cell / 4)]
        const [left, top] = [cells[at]! % 4, Math.floor(cells[at]! / 4)]
        expect(Math.abs(x - left) + Math.abs(y - top)).toBe(1)
      }
    }
    const all = arrows.flatMap(({ cells }) => cells)
    expect(new Set(all).size).toBe(all.length)
  })

  it('are links only where the first arrow was in the way', () => {
    for (const [at, { link }] of arrows.entries()) {
      if (at > 0) expect(obstacle(at, board)?.arrow === 0).toBe(link)
    }
  })
})

it('one card shows an arrow that is blocked', () => {
  expect(obstacle(0, { width: 4, height: 4, arrows: lessons[1]!.arrows })).toEqual({
    arrow: 1,
    free: 1,
  })
})
