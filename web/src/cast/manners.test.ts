import { expect, test } from 'vitest'
import { Bag, Manners } from './manners'

test('a host answers at once, but does not chatter about everything', () => {
  const manners = new Manners()
  const about = (moment: Parameters<Manners['about']>[0], now: number) =>
    manners.about(moment, now, 'chatty')?.speak
  expect(about('hello', 0)).toBe(true)
  manners.takes(3)
  // It would interrupt itself.
  expect(about('win', 1)).toBeUndefined()
  // Something that somebody has asked for, and something that matters more than that
  expect(about('poke', 2)).toBe(true)
  manners.takes(2)
  expect(about('boom', 3)).toBeUndefined()
  expect(about('boom', 5)).toBe(true)
  manners.takes(2)
  // Too soon for another line, but not for a smile.
  expect(about('win', 12)).toBe(false)
  expect(about('win', 13)).toBeUndefined()
  expect(about('win', 15)).toBe(true)
  // Copilots win all the time.
  expect(about('win', 40)).toBe(false)
  expect(about('win', 61)).toBe(true)
})

test('a quiet host needs longer, and never thinks aloud', () => {
  const manners = new Manners()
  expect(manners.about('win', 0, 'quiet')?.speak).toBe(true)
  expect(manners.about('win', 100, 'quiet')?.speak).toBe(false)
  expect(manners.lull(1e6, 'quiet', 0)).toBe(false)
  expect(manners.lull(40, 'chatty', 0)).toBe(false)
  expect(manners.lull(50, 'chatty', 0)).toBe(true)
  expect(manners.lull(50, 'chatty', 1)).toBe(false)
  expect(manners.lull(100, 'usual', 0)).toBe(false)
})

test('nothing is said twice in a row, and everything in the end', () => {
  const bag = new Bag(['a', 'b', 'c'])
  const all = Array.from({ length: 300 }, () => bag.draw())
  expect(all.some((one, at) => at > 0 && one === all[at - 1])).toBe(false)
  for (let at = 0; at < 300; at += 3) expect(new Set(all.slice(at, at + 3)).size).toBe(3)
  expect(new Bag(['a']).draw()).toBe('a')
  expect(new Bag([]).draw()).toBeUndefined()
})
