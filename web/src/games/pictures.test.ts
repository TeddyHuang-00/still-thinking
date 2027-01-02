import { expect, test } from 'vitest'
import type { View } from '../engine/protocol'
import { picture } from './mines/picture'
import { pictures } from './pictures'

/** Only what a picture is made of. */
const view = (parts: Record<string, unknown>) => parts as unknown as View

test('a sideways share keeps every Minesweeper cell where the player saw it', () => {
  const board = { width: 2, cells: '0F1.2X' }
  expect(picture(board, true)).toEqual({
    columns: 3,
    keys: Array.from('012F.X', (cell) => cell.charCodeAt(0)),
  })
})

test('the player’s boards are drawn like those of agents', () => {
  const { mines, merge, tower, sudoku, nonogram, pipes, arrows } = pictures
  const field = { width: 3, cells: '01.F..' }
  expect(mines.own(view({ mines: { ...field, height: 2 } }))).toMatchObject(field)
  const tiles = [
    { id: 1, cell: 3, power: 2 },
    { id: 2, cell: 0, power: 31 },
  ]
  expect(merge.own(view({ merge: { board: { side: 2, tiles } } }))).toEqual([31, 0, 0, 2])
  const pegs = [[3, 1], [2], []]
  expect(tower.own(view({ tower: { board: { pegs } } }))).toEqual(pegs)
  const grid = { digits: [1, 0, 2, 0], given: [true, false, false, false] }
  expect(sudoku.own(view({ sudoku: grid }))).toEqual([11, 0, 2, 0])
  expect(nonogram.own(view({ nonogram: { cells: '#x.-' } }))).toBe('#x.-')
  const water = { width: 2, tiles: [3, 5], reach: [0, null] }
  expect(pipes.own(view({ pipes: water }))).toEqual({ width: 2, tiles: [19, 5] })
  // One turns a corner, with its head at the end of the first row. The other has left.
  const flying = [
    { cells: [1, 0, 2], gone: false },
    { cells: [3, 1], gone: true },
  ]
  const board = { width: 2, height: 2, arrows: flying }
  expect(arrows.own(view({ arrows: board }))).toEqual({ width: 2, cells: [6, 24, 1, 0] })
})

test('the player’s snake leads to its head, also through a wall', () => {
  const board = { side: 3, body: [0, 2, 5], food: [{ cell: 7, left: null }] }
  const court = pictures.snake.own(view({ snake: { board } }))
  expect(court).toBe('H.>..^.o.')
  expect(pictures.snake.picture(court)).toMatchObject({
    columns: 3,
    keys: [24, 0, 6, 0, 0, 1, 0, 32, 0],
  })
})

test('there is no board of a game that isn’t open yet', () => {
  for (const { own } of Object.values(pictures)) {
    const nothing = { mines: undefined, merge: null, tower: null, snake: null, sudoku: null }
    expect(own(view({ ...nothing, pipes: null, nonogram: null, arrows: null }))).toBeUndefined()
  }
})
