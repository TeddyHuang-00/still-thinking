import { expect, test } from 'vitest'
import { outline } from './contours'

/** Heights from rows of digits. */
const heights = (...rows: string[]) => Float64Array.from([...rows.join('')].map(Number))

test('a hole has one closed line around it, half way between two points', () => {
  const path = outline(heights('999', '919', '999'), 3, 5, 10, 0)
  expect(path.match(/M/g)).toHaveLength(1)
  expect(path.endsWith('Z')).toBe(true)
  const points = path.match(/[\d.]+ [\d.]+/g)!.sort()
  expect(points).toEqual(['10.0 15.0', '10.0 5.0', '15.0 10.0', '5.0 10.0'].sort())
})

test('two holes have two lines, also if they touch at a corner', () => {
  const apart = outline(heights('99999', '91919', '99999', '99999', '99999'), 5, 5, 1, 0)
  expect(apart.match(/Z/g)).toHaveLength(2)
  const corner = outline(heights('9999', '9199', '9919', '9999'), 4, 5, 1, 0)
  expect(corner.match(/Z/g)).toHaveLength(2)
})

test('a hill in a hole has a line of its own', () => {
  const path = outline(heights('99999', '91119', '91919', '91119', '99999'), 5, 5, 1, 0)
  expect(path.match(/Z/g)).toHaveLength(2)
})

test('nothing low, nothing drawn', () => {
  expect(outline(heights('99', '99'), 2, 5, 1, 0)).toBe('')
})
