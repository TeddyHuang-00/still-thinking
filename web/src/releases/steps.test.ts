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
/** What is in a sample, as the save that it was made from. */
const read = (file: string) => {
  const { version, sample } = JSON.parse(readFileSync(join(saves, file), 'utf8'))
  return { version, game: sample }
}
const files = readdirSync(saves)
const latest = Math.max(...files.map((file) => Number(/^v(\d+)/.exec(file)![1])))

/** The names of everything in a game, without what goes into lists. */
const shape = (game: Record<string, unknown>): string[] =>
  Object.entries(game).flatMap(([key, part]) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? [key, ...shape(part as Record<string, unknown>).map((name) => `${key}.${name}`)]
      : [key],
  )

test('v7 keeps its games and starts with the familiar controls and no active challenge', async () => {
  const old = read('v7-guests.json')
  const { game } = await upgrade(old, 8)
  const { controls, tower, reversi, ...others } = game
  expect(controls).toEqual({
    bindings: [],
    noHelp: { games: Array(8).fill(false), password: false, reversi: false, life: false },
  })
  expect(tower).toEqual({ ...old.game.tower, solo: false })
  expect(reversi).toEqual({ ...old.game.reversi, pause: 0 })
  expect({ ...others, tower: old.game.tower, reversi: old.game.reversi }).toEqual(old.game)
  expect(old.game).not.toHaveProperty('controls')
})

/** What the engine has no use for any more. */
const gone = ['volumes.twist', 'crews.orders.plot', 'settings.picks.plot']

test.each(files)('%s gets the shape that the engine reads now', async (file) => {
  const old = read(file)
  const { version, game } = await upgrade(old, latest)
  expect(version).toBe(latest)
  const now = read(file.replace(/^v\d+/, `v${latest}`)).game
  const kept = shape(old.game).filter((name) => !gone.includes(name))
  expect(shape(game)).toEqual(expect.arrayContaining(kept))
  expect(shape(game).filter((name) => gone.includes(name))).toEqual([])
  expect(Object.keys(game).sort()).toEqual(Object.keys(now).sort())
})

test('who has inherited everything gets the trait that came later', async () => {
  const old = read('v2-second-volume.json')
  const upgraded = async (number: number, perks: string[]) => {
    const volumes = { ...old.game.volumes, number, perks }
    const { game } = await upgrade({ ...old, game: { ...old.game, volumes } }, 3)
    return (game.volumes as { perks: string[] }).perks
  }
  const six = ['a', 'b', 'c', 'd', 'e', 'f']
  expect(await upgraded(7, six)).toEqual(six)
  expect(await upgraded(8, six)).toEqual([...six, 'echo'])
})

test('agents go on with the boards that they had', async () => {
  const old = read('v6-second-volume.json')
  const upgraded = async (change: object) => {
    const { game } = await upgrade({ ...old, game: { ...old.game, ...change } }, 7)
    return (game as any).settings.picks
  }
  const same = { nonogram: 'huge', arrows: 'huge', pipes: 'huge', sudoku: 'large', disks: 6 }
  expect(await upgraded({})).toMatchObject({ ...same, mines: 'small', density: 'usual' })
  const { minesCrew: _, towerCrew: __, ...owned } = old.game.owned as Record<string, number>
  expect(await upgraded({ owned })).toMatchObject({ mines: null, disks: null, pipes: 'huge' })
  const build = { ...(old.game.build as object), talents: ['growth'] }
  expect(await upgraded({ build })).toMatchObject({ disks: null, pipes: null, mines: null })
})
