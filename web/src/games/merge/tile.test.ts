import { expect, test } from 'vitest'
import { grew, WILD } from './tile'

test('a tile grows by merging, whichever of the two was a star', () => {
  expect(grew(3, 4)).toBe(true)
  expect(grew(WILD, 4)).toBe(true)
  expect(grew(4, 4)).toBe(false)
  expect(grew(WILD, WILD)).toBe(false)
})

test('nothing grows when a slide is taken back', () => {
  expect(grew(4, 3)).toBe(false)
  expect(grew(4, WILD)).toBe(false)
})
