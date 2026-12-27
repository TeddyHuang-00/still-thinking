import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { upgrade, upToDate, type Step, type Steps } from './steps'

const known: Record<number, Step> = {
  2: (game) => ({ ...game, gems: 0 }),
  // Version 3 had nothing but news.
  4: ({ gold, ...game }) => ({ ...game, ore: gold }),
}
const steps: Steps = async (version) => known[version]

test('a save takes every step from its version on', async () => {
  const old = { version: 1, game: { gold: 5 } }
  expect(await upgrade(old, 4, steps)).toEqual({ version: 4, game: { ore: 5, gems: 0 } })
  const newer = { version: 2, game: { gold: 5 } }
  expect(await upgrade(newer, 4, steps)).toEqual({ version: 4, game: { ore: 5 } })
})

test('a save from before the first version is refused', async () => {
  await expect(upgrade({ version: 0, game: {} }, 3, steps)).rejects.toThrow()
})

test('anything but an older save is left alone', async () => {
  for (const text of ['', 'no save', '5', 'null', '{"game":{}}', '{"version":1,"game":{}}']) {
    expect(await upToDate(text, 1, steps)).toBe(text)
  }
  expect(await upToDate('{"version":7,"game":{}}', 1, steps)).toBe('{"version":7,"game":{}}')
})

const saves = join(import.meta.dirname, '../../../crates/engine/tests/saves')
const read = (file: string) => JSON.parse(readFileSync(join(saves, file), 'utf8'))
const files = readdirSync(saves)
const latest = Math.max(...files.map((file) => Number(/^v(\d+)/.exec(file)![1])))

/** The names of everything in a game, without what goes into lists. */
const shape = (game: Record<string, unknown>): string[] =>
  Object.entries(game).flatMap(([key, part]) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? [key, ...shape(part as Record<string, unknown>).map((name) => `${key}.${name}`)]
      : [key],
  )

test.each(files)('%s gets the shape that the engine reads now', async (file) => {
  const old = read(file)
  const { version, game } = await upgrade(old, latest)
  expect(version).toBe(latest)
  const now = read(file.replace(/^v\d+/, `v${latest}`)).game
  expect(shape(game)).toEqual(expect.arrayContaining(shape(old.game)))
  expect(Object.keys(game).sort()).toEqual(Object.keys(now).sort())
})
