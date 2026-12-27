import { expect, test } from 'vitest'
import { upgrade, type Steps } from './older'
import { upToDate } from './upToDate'

const steps: Steps = {
  1: (game) => ({ ...game, gems: 0 }),
  2: ({ gold, ...game }) => ({ ...game, ore: gold }),
}

test('a save takes every step from its version on', () => {
  const old = { version: 1, game: { gold: 5 } }
  expect(upgrade(old, 3, steps)).toEqual({ version: 3, game: { ore: 5, gems: 0 } })
  const newer = { version: 2, game: { gold: 5 } }
  expect(upgrade(newer, 3, steps)).toEqual({ version: 3, game: { ore: 5 } })
})

test('a save that no step leads on from is refused', () => {
  expect(() => upgrade({ version: 0, game: {} }, 3, steps)).toThrow()
})

test('anything but an older save is left alone', async () => {
  for (const text of ['', 'no save', '5', 'null', '{"game":{}}', '{"version":1,"game":{}}']) {
    expect(await upToDate(text, 1)).toBe(text)
  }
  expect(await upToDate('{"version":7,"game":{}}', 1)).toBe('{"version":7,"game":{}}')
})
