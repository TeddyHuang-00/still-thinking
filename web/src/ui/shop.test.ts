import { expect, test } from 'vitest'
import { games, guests } from '../engine/games'
import type { Upgrade } from '../engine/protocol'
import english from '../text/en'
import { gameOf, soldOn } from './shop'

test('each upgrade belongs to exactly one game', () => {
  const pages = [...games, ...guests]
  for (const upgrade of Object.keys(english.shop.upgrades) as Upgrade[]) {
    const names = pages.filter((page) => upgrade.startsWith(page))
    expect(names.length, upgrade).toBeLessThanOrEqual(1)
    expect(pages, upgrade).toContain(gameOf(upgrade))
    if (names.length) expect(gameOf(upgrade), upgrade).toBe(names[0])
  }
})

test('a desk can be sold one game earlier than the one it opens', () => {
  expect(soldOn('mergeDesk')).toBe('mines')
  expect(soldOn('towerDesk')).toBe('merge')
  expect(soldOn('snakeDesk')).toBe('tower')
  expect(gameOf('mergeDesk')).toBe('merge')
  expect(gameOf('towerDesk')).toBe('tower')
  expect(gameOf('snakeDesk')).toBe('snake')
})

test('shared tools still have a home for tips and purchases', () => {
  expect(gameOf('habits')).toBe('mines')
  expect(gameOf('queue')).toBe('tower')
  expect(gameOf('surge')).toBe('snake')
  expect(gameOf('studyLines')).toBe('sudoku')
  expect(gameOf('main')).toBe('pipes')
  expect(gameOf('hookEffects')).toBe('arrows')
})
