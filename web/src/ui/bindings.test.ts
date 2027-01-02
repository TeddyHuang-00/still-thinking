import { describe, expect, test } from 'vitest'
import { games, guests } from '../engine/games'
import {
  assigned,
  byId,
  conflict,
  controlsFor,
  decode,
  edit,
  lookup,
  swap,
  vim,
  type Pairs,
} from './bindings'

describe('keyboard layouts', () => {
  for (const game of [...games, ...guests]) {
    test(`${game} has no double bookings in either preset, including future tools`, () => {
      for (const pairs of [[], vim] as Pairs[]) {
        const map = decode(pairs)
        expect(map.size).toBe(pairs.length)
        const keys = controlsFor(game)
          .map((slot) => assigned(map, slot))
          .filter(Boolean)
        expect(new Set(keys).size).toBe(keys.length)
      }
    })
  }

  test('Vim adds movement without taking away arrows, steering or the hammer', () => {
    const keys = decode(vim)
    for (const game of [...games, ...guests]) {
      if (game === 'tower') continue
      expect(lookup(keys, 'h', game)).toBe('left')
      expect(lookup(keys, 'l', game)).toBe('right')
      expect(lookup(keys, 'arrowleft', game)).toBe('left')
      if (game === 'password') continue
      expect(lookup(keys, 'j', game)).toBe('down')
      expect(lookup(keys, 'k', game)).toBe('up')
    }
    expect(lookup(keys, 'w', 'snake')).toBe('up')
    expect(lookup(keys, 'a', 'merge')).toBe('left')
    expect(lookup(keys, 'b', 'merge')).toBe('mergeHammer')
    expect(lookup(keys, 'r', 'life')).toBe('lifeMemory')
    expect(lookup(new Map(), 'h', 'merge')).toBe('mergeHammer')
    expect(lookup(new Map(), 'j', 'mines')).toBeUndefined()
  })

  test('the same key may have different meanings on different boards', () => {
    const first = edit([], 'mines.flag', 'v')
    const both = edit(first, 'merge.new', 'v')
    expect(lookup(decode(both), 'v', 'mines')).toBe('flag')
    expect(lookup(decode(both), 'f', 'mines')).toBeUndefined()
    expect(lookup(decode(both), 'v', 'merge')).toBe('new')
    expect(lookup(decode(both), 'n', 'tower')).toBe('new')
    expect(conflict(decode(both), 'help', 'v')).toBeTruthy()
    expect(conflict(decode(both), 'mines.new', 'v')).toBeTruthy()
    expect(conflict(decode(both), 'mines.new', 'u')).toBeUndefined()
    expect(conflict(decode(both), 'mines.new', 'b')).toBeTruthy()
    expect(edit(first, 'mines.flag', 'f')).toEqual([])
    expect(lookup(decode(edit(first, 'mines.flag', '')), 'v', 'mines')).toBeUndefined()
  })

  test('the editor offers only swaps that are safe for both controls on all boards', () => {
    const flag = byId('mines.flag')!
    const swapNew = swap(new Map(), flag, byId('mines.new')!)
    expect(lookup(decode(swapNew!), 'n', 'mines')).toBe('flag')
    expect(lookup(decode(swapNew!), 'f', 'mines')).toBe('new')
    // Other boards still need N, and Enter is reserved for focused controls.
    expect(swap(new Map(), byId('help')!, byId('mines.new')!)).toBeUndefined()
    expect(swap(new Map(), flag, byId('mines.play')!)).toBeUndefined()
    expect(swap(decode(swapNew!), flag, byId('mines.new')!)).toEqual([])
  })

  test('swaps are checked as a whole and invalid imports fall back safely', () => {
    const swap: Pairs = [
      ['mines.flag', 'n'],
      ['mines.new', 'f'],
    ]
    expect(lookup(decode(swap), 'n', 'mines')).toBe('flag')
    for (const pair of [
      ['mines.flag', 'n'],
      ['mines.flag', 'escape'],
      ['mines.flag', '/'],
      ['__proto__', 'a'],
    ]) {
      expect(decode([pair as [string, string]]).size).toBe(0)
    }
  })
})
