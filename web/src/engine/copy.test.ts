import { beforeEach, expect, test } from 'vitest'
import { Copy } from './copy'
import { pack, unpack } from './pack'
import type { FileState, Progress } from './protocol'
import type { Storage } from './storage'

/** A game that is nothing but its progress. */
const game = (moves: number) => JSON.stringify({ moves })
const progress = (save: string): Progress => {
  const { moves } = JSON.parse(save)
  if (typeof moves !== 'number') throw new Error('damaged')
  return { generation: 1, version: 1, parameters: 0, open: 0, played: 0, moves, at: 0 }
}

class File {
  name = 'game.txt'
  gone = false
  permission = 'granted'
  constructor(public text = '') {}
  queryPermission = async () => this.permission
  isSameEntry = async (other: unknown) => other === this
  getFile = async () => {
    if (this.gone) throw new Error('NotFoundError')
    return { text: async () => this.text }
  }
  createWritable = async () => {
    let next = ''
    return { write: async (text: string) => (next = text), close: async () => (this.text = next) }
  }
}

let kept: Map<string, unknown>
let here: string | undefined
let states: FileState[]

/** The game, opened again in the same browser. */
function browser() {
  const storage = {
    read: async (key: string) => kept.get(key),
    keep: async (key: string, value: unknown) => void kept.set(key, value),
    forget: async (...keys: string[]) => {
      for (const key of keys) kept.delete(key)
    },
  }
  return new Copy(storage as unknown as Storage, {
    save: () => here,
    progress: () => (here === undefined ? undefined : progress(here)),
    look: async (save) => progress(save),
    use: async (save) => void (here = save),
    tell: (state) => states.push(state),
  })
}
const handle = (file: File) => file as unknown as FileSystemFileHandle
const last = () => states.at(-1)

beforeEach(() => {
  kept = new Map()
  here = game(5)
  states = []
})

test('a new file gets a copy, and keeps up with the game', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  expect(await unpack(file.text)).toBe(game(5))
  here = game(6)
  await copy.refresh()
  expect(await unpack(file.text)).toBe(game(6))
  expect(last()).toMatchObject({ is: 'kept', file: 'game.txt' })

  // Nobody asks about a file that only this browser has written.
  here = game(9)
  await browser().open()
  expect(await unpack(file.text)).toBe(game(9))
  expect(states.some(({ is }) => is === 'differs')).toBe(false)
})

test.each(['here', 'there'] as const)('two games are left to the player: %s', async (keep) => {
  const other = await pack(game(80))
  const file = new File(other)
  const copy = browser()
  await copy.link(handle(file))
  expect(last()).toMatchObject({ is: 'differs', here: { moves: 5 }, there: { moves: 80 } })
  // Nothing is overwritten in the meantime.
  await copy.refresh()
  expect(file.text).toBe(other)
  expect(here).toBe(game(5))

  await copy.settle(keep)
  const winner = game(keep === 'here' ? 5 : 80)
  expect(here).toBe(winner)
  expect(await unpack(file.text)).toBe(winner)
  expect(last()).toMatchObject({ is: 'kept' })
})

test.each(['here', 'there'] as const)(
  'a stale choice never replaces a newer file: %s',
  async (side) => {
    const file = new File(await pack(game(12)))
    const copy = browser()
    await copy.link(handle(file))
    file.text = await pack(game(18))
    await copy.settle(side)
    expect(here).toBe(game(5))
    expect(await unpack(file.text)).toBe(game(18))
    expect(last()).toMatchObject({ is: 'differs', there: { moves: 18 } })
  },
)

test('another computer that writes to the file is noticed while playing', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  file.text = await pack(game(7))
  await copy.refresh()
  expect(last()).toMatchObject({ is: 'differs', there: { moves: 7 } })
})

test('a game that has not begun, or was lost, makes way for the file', async () => {
  for (const empty of [game(0), undefined]) {
    here = empty
    const file = new File(await pack(game(80)))
    await browser().link(handle(file))
    expect(here).toBe(game(80))
    expect(last()).toMatchObject({ is: 'kept' })
  }
})

test('a browser that lost only its game takes it back from the file', async () => {
  const file = new File()
  await browser().link(handle(file))
  here = undefined
  await browser().open()
  expect(here).toBe(game(5))
})

test('a file that holds something else is never touched', async () => {
  for (const text of ['Dear diary', await pack('{}')]) {
    const file = new File(text)
    await browser().link(handle(file))
    expect(file.text).toBe(text)
    expect(last()).toMatchObject({ is: 'none', problem: expect.any(String) })
    expect(kept.has('file')).toBe(false)
  }
})

test('another file with the old contents still needs its own choice after a reload', async () => {
  const old = new File()
  const copy = browser()
  await copy.link(handle(old))
  const backup = new File(old.text)
  old.text = 'a shopping list'
  here = game(7)
  await copy.refresh()
  expect(last()).toMatchObject({ is: 'lost' })
  await copy.link(handle(backup))
  expect(last()).toMatchObject({ is: 'differs' })
  await browser().open()
  expect(await unpack(backup.text)).toBe(game(5))
  expect(last()).toMatchObject({ is: 'differs', here: { moves: 7 }, there: { moves: 5 } })
})

test('without its file the game goes on, and finds it again later', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  file.gone = true
  await copy.refresh()
  expect(last()).toEqual({ is: 'lost', file: 'game.txt' })
  expect(here).toBe(game(5))
  file.gone = false
  await copy.refresh()
  expect(last()).toMatchObject({ is: 'kept' })
})

test('a browser that wants permission again is not asked behind the back', async () => {
  const file = new File()
  await browser().link(handle(file))
  file.permission = 'prompt'
  await browser().open()
  expect(last()).toMatchObject({ is: 'asleep', handle: file })
})

test('a file that disappears during the permission prompt is reported as lost', async () => {
  const file = new File()
  await browser().link(handle(file))
  file.permission = 'prompt'
  const copy = browser()
  await copy.open()
  expect(last()).toMatchObject({ is: 'asleep' })

  file.permission = 'granted'
  file.gone = true
  await copy.link(handle(file))
  expect(last()).toEqual({ is: 'lost', file: 'game.txt' })
  expect(here).toBe(game(5))

  file.gone = false
  await copy.refresh()
  expect(last()).toMatchObject({ is: 'kept' })
})

test('reloading before an import conflict is settled leaves the backup untouched', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  const original = file.text
  await copy.replace('import', () => (here = game(12)))
  await copy.refresh()
  expect(last()).toMatchObject({ is: 'differs' })
  await browser().open()
  expect(file.text).toBe(original)
  expect(here).toBe(game(12))
  expect(last()).toMatchObject({ is: 'differs', here: { moves: 12 }, there: { moves: 5 } })
})

test('resetting the game leaves the old file even on an immediate reload', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  const original = file.text
  await copy.replace('startOver', () => (here = game(0)))
  expect(last()).toMatchObject({ is: 'none' })
  await browser().open()
  expect(file.text).toBe(original)
  expect(here).toBe(game(0))
})

test('choosing an unplayed save still counts as choosing a different game', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  await copy.replace('import', () => (here = game(0)))
  await copy.refresh()
  expect(here).toBe(game(0))
  expect(last()).toMatchObject({ is: 'differs' })
  await browser().open()
  expect(here).toBe(game(0))
  expect(await unpack(file.text)).toBe(game(5))
  expect(last()).toMatchObject({ is: 'differs', here: { moves: 0 }, there: { moves: 5 } })
})

test('a pending write finishes with the old game before the new one can replace it', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  here = game(6)
  const updating = copy.refresh()
  await copy.replace('import', () => (here = game(12)))
  await updating
  await copy.refresh()
  expect(await unpack(file.text)).toBe(game(6))
  expect(last()).toMatchObject({ is: 'differs', here: { moves: 12 }, there: { moves: 6 } })
})

test('unlinking during a comparison leaves the file alone', async () => {
  const file = new File()
  const copy = browser()
  await copy.link(handle(file))
  const before = file.text
  await copy.replace('import', () => (here = game(1)))
  await copy.refresh()
  expect(last()).toMatchObject({ is: 'differs' })
  await copy.unlink()
  await copy.refresh()
  expect(file.text).toBe(before)
  expect(last()).toEqual({ is: 'none' })
})
