import { describe, expect, test } from 'vitest'
import { between, glide, line } from './way'

describe('on a court of 6 by 6', () => {
  test('a line passes through the middle of each cell', () => {
    expect(line([0, 1, 7], 6)).toBe('M5 5L15 5L15 15')
  })

  test('a line leaves on one side and comes in on the other', () => {
    expect(line([1, 0, 5], 6)).toBe('M15 5L5 5L-5 5M65 5L55 5')
    expect(line([30, 0], 6)).toBe('M5 55L5 65M5 -5L5 5')
  })

  test('the moving ends join the body even through a corner, then stop at cell centers', () => {
    const draw = glide([7, 1, 0], 6, 6)
    expect(draw(0).way).toBe(line([1, 0, 6], 6))
    expect(draw(0.25).way).toBe('M15 7.5L15 5L5 5L5 12.5')
    expect(draw(1).way).toBe(line([7, 1, 0], 6))
  })

  test('the tail stays put while the snake grows', () => {
    expect(glide([2, 1, 0], 6)(0.5).way).toBe('M20 5L15 5L5 5')
  })

  test('only an open wall splits the stroke, even when both ends cross it', () => {
    const draw = glide([6, 11, 5], 6, 0)
    expect(draw(0.5)).toEqual({
      heads: [
        { x: 60, y: 15 },
        { x: 0, y: 15 },
      ],
      way: 'M0 15L-5 15M60 15L55 15L55 5L60 5M-10 5L0 5',
    })
    expect(draw(1).way).toBe('M5 15L-5 15M65 15L55 15L55 5')
  })

  test('a wrapped ribbon keeps the same spacing between beads as both ends move', () => {
    const draw = glide([1, 0, 5, 11], 6, 17)
    expect(draw(0.25).way).toBe('M7.5 5L5 5L-5 5M67.5 5L55 5L55 15L55 22.5')
  })

  test('what passes through a wall is seen on both sides', () => {
    expect(between(0, 6, 6, 0.25)).toEqual([{ x: 5, y: 7.5 }])
    expect(between(0, 5, 6, 0.75)).toEqual([
      { x: -2.5, y: 5 },
      { x: 57.5, y: 5 },
    ])
  })
})
