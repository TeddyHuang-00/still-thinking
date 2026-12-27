import { describe, expect, test } from 'vitest'
import { en } from '../text/en-shell'
import { setShellWords } from '../text/shell'
import { cellAt, cellName, cellsAt, column, columnAt } from './cells'
import { choose, find } from './choose'
import { Refusal } from './reply'

setShellWords(en)
const grid = { width: 10, height: 13 }

test('columns have a name each, also after z', () => {
  expect([0, 1, 25, 26, 27, 51, 52].map(column)).toEqual(['a', 'b', 'z', 'aa', 'ab', 'az', 'ba'])
  for (let x = 0; x < 100; x++) expect(columnAt(column(x))).toBe(x)
})

describe('cells', () => {
  test('are found by the names beside the board', () => {
    expect(cellAt('a1', grid)).toBe(0)
    expect(cellAt('J13', grid)).toBe(129)
    for (let cell = 0; cell < 130; cell++) expect(cellAt(cellName(cell, 10), grid)).toBe(cell)
  })

  test('may be named with the row first', () => {
    expect(cellAt('4c', grid)).toBe(cellAt('c4', grid))
  })

  test('come in lists and areas, each of them once', () => {
    expect(cellsAt(['a1', 'c1,b1'], grid)).toEqual([0, 2, 1])
    expect(cellsAt(['b2:a1', 'a1'], grid)).toEqual([0, 1, 10, 11])
  })

  test.each(['', 'c', '4', 'c4d', '4c4', 'k1', 'a14', 'a0', 'a1:', 'a1:b2:c3', '-1', 'c-4'])(
    '%j is none',
    (word) => {
      expect(() => cellsAt(word === '' ? [] : [word], grid)).toThrow(Refusal)
    },
  )
})

describe('choices', () => {
  const sizes = { small: '小', medium: 'Middle', large: 'Large' }

  test('are found by either name, or by how it begins', () => {
    for (const word of ['medium', 'MIDDLE', 'mid', 'med']) expect(find(word, sizes)).toBe('medium')
    expect(find('小', sizes)).toBe('small')
  })

  test('must be clear', () => {
    expect(find('m', { mines: 'Mines', merge: '2048' })).toBeUndefined()
    expect(find('', sizes)).toBeUndefined()
    expect(() => choose('huge', sizes)).toThrow('small, medium, large')
  })
})
