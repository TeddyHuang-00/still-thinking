import { describe, expect, test } from 'vitest'
import en from '../text/en/shell'
import { setShellWords } from '../text/shell'
import { hasUse, obey, turned } from './obey'
import { Refusal, type Command } from './reply'

setShellWords(en)

const told = (more: Partial<Command>): Command => ({
  name: 'tell',
  run: (words, name, flags) => [name, ...words, flags].join('|'),
  ...more,
})

describe('a command', () => {
  test('takes nothing, unless it says so', () => {
    expect(obey(told({}), [], 'tell')).toBe('tell|')
    expect(() => obey(told({}), ['a', 'b'], 'tell')).toThrow(
      'tell has no idea what to do with a b.',
    )
  })

  test('takes so many words', () => {
    expect(obey(told({ follows: 2 }), ['a', 'b'], 'say')).toBe('say|a|b|')
    expect(() => obey(told({ follows: 2 }), ['a', 'b', 'c'], 'say')).toThrow('do with c.')
  })

  test('takes a name of several words', () => {
    expect(obey(told({ follows: 'name' }), ['toy', 'box'], 'tell')).toBe('tell|toy box|')
    expect(obey(told({ follows: 'name' }), [], 'tell')).toBe('tell|')
  })

  test('takes the letters that it knows, wherever they stand', () => {
    const command = told({ follows: 1, flags: 'la' })
    expect(obey(command, ['-a', 'b', '-L'], 'tell')).toBe('tell|b|al')
    expect(obey(command, ['-la'], 'tell')).toBe('tell|la')
    expect(() => obey(command, ['-lx'], 'tell')).toThrow('do with -lx.')
    // Neither of these is one.
    expect(obey(command, ['-'], 'tell')).toBe('tell|-|')
    expect(obey(command, ['-5'], 'tell')).toBe('tell|-5|')
  })

  test('takes whatever comes as it is', () => {
    expect(obey(told({ follows: 'anything' }), ['-rf', '/'], 'tell')).toBe('tell|-rf|/|')
  })
})

test('nothing is suggested where nothing can follow', () => {
  expect(hasUse(told({}), [''])).toBe(false)
  expect(hasUse(told({ follows: 1 }), ['-f', ''])).toBe(true)
  expect(hasUse(told({ follows: 1 }), ['a', ''])).toBe(false)
  expect(hasUse(told({ follows: 'name' }), ['a', ''])).toBe(false)
  expect(hasUse(told({ follows: 'anything' }), ['a', ''])).toBe(true)
})

test('a switch goes where somebody says, or the other way round', () => {
  expect([turned(undefined, true), turned(undefined, false)]).toEqual([false, true])
  expect([turned('on', true), turned('off', true)]).toEqual([true, false])
  expect(() => turned('banana', true)).toThrow(Refusal)
})
