import { expect, test, vi } from 'vitest'
import { games, guests } from '../engine/games'
import album from '../text/en/album'
import { sheets } from './sticker-sheets'
import type { Part } from './reached'

vi.mock('../engine/client.svelte', () => ({ engine: {} }))
const { isKnown, sheetsOf } = await import('./reached')

const everything = new Set<Part>([...games, ...guests, 'versions', 'generations', 'next'])
const start = new Set<Part>(['mines'])

/** Words that say too much to somebody who hasn't come that far. */
const words: Partial<Record<Part, RegExp>> = {
  merge: /2048|silicon|\btiles?\b/i,
  tower: /hanoi|\bchips?\b|\btowers?\b/i,
  snake: /snake|charge|turbo|bites/i,
  sudoku: /sudoku|tokens?\b|research/i,
  pipes: /pipe|bandwidth|\bturns?\b/i,
  nonogram: /nonogram|pixels?\b|memor(y|ies)|seven games/i,
  arrows: /arrow|\bhooks?\b|signal/i,
  password: /passwords?\b|\bpar\b/i,
  reversi: /reversi|\bdiscs?\b/i,
  life: /\bcells?\b|\bgliders?\b/i,
  versions: /version|parameter|\bskills?\b/i,
  generations: /generation/i,
  next: /\bbugs?\b|\btraits?\b/i,
}

test('no sticker tells of what is still to come', () => {
  for (const feat of sheets.flatMap((sheet) => sheet.feats)) {
    const { how } = album.stamps[feat]
    const told = Object.values(words).some((word) => word.test(how))
    if (told) expect(isKnown(feat, [], start), `${feat}: ${how}`).toBe(false)
    expect(isKnown(feat, [], everything), feat).toBe(true)
  }
})

test('the album grows with the game', () => {
  const first = sheetsOf([], start)
  expect(first.length).toBeLessThan(sheets.length / 2)
  expect(first.every((sheet) => !sheet.from)).toBe(true)
  expect(sheetsOf([], everything)).toHaveLength(sheets.length)
})

test('whatever has been earned can be seen', () => {
  expect(isKnown('plotTwist', ['plotTwist'], start)).toBe(true)
  expect(sheetsOf(['plotTwist'], start).flatMap(({ feats }) => feats)).toContain('plotTwist')
})
