import { expect, test } from 'vitest'
import type { GameId, View } from '../engine/protocol'
import { around, onBoard } from './cues'

type Desk<Game extends GameId> = NonNullable<View[Game]>

/** What is heard when only some of a board changes. */
function heard<Game extends GameId>(game: Game, before: Partial<Desk<Game>>, change: object) {
  const view = (desk: object) => ({ [game]: desk }) as unknown as View
  return onBoard(game, view(before), view({ ...before, ...change })).map(({ effect, size }) =>
    size ? `${effect} ${size}` : effect,
  )
}

test('mines', () => {
  const board: Partial<Desk<'mines'>> = {
    number: 1,
    status: 'playing',
    cells: '1.F.',
    flags: 1,
    haul: 0,
    chain: 0,
    blasts: 0,
    fuses: 0,
  }
  expect(heard('mines', board, { cells: '12F1' })).toEqual(['dig 2'])
  expect(heard('mines', board, { cells: '1FF.', flags: 2 })).toEqual(['flag'])
  expect(heard('mines', board, { cells: '1...', flags: 0 })).toEqual(['unflag'])
  expect(heard('mines', board, { cells: '1XF*', status: 'lost' })).toEqual(['boom'])
  expect(heard('mines', board, { cells: '12F1', status: 'won', chain: 3 })).toEqual(['win 3'])
  expect(heard('mines', { ...board, haul: 9, chain: 2 }, { haul: 0, chain: 0 })).toEqual(['bank 2'])
  expect(heard('mines', board, { number: 2, cells: '....' })).toEqual(['deal'])
  expect(heard('mines', board, {})).toEqual([])
})

test('2048', () => {
  const inner = {
    number: 1,
    tiles: [
      { id: 1, cell: 0, power: 3 },
      { id: 2, cell: 1, power: 3 },
    ],
    stuck: false,
    best: 5,
    hammers: 0,
    rescues: 0,
    undos: 1,
  }
  const slide = (change: object) =>
    heard('merge', { board: inner } as unknown as Desk<'merge'>, { board: { ...inner, ...change } })
  const merged = [
    { id: 1, cell: 0, power: 4 },
    { id: 3, cell: 5, power: 1 },
  ]
  expect(slide({ tiles: merged })).toEqual(['merge 4'])
  expect(slide({ tiles: [...inner.tiles, { id: 3, cell: 5, power: 1 }] })).toEqual(['slide'])
  expect(slide({ tiles: merged, best: 7 })).toEqual(['record 7'])
  expect(slide({ undos: 0 })).toEqual(['undo'])
})

test('hanoi', () => {
  const inner = { number: 1, disks: 3, pegs: [[3, 2, 1], [], []], moves: 0, done: false }
  const carry = (change: object) =>
    heard('tower', { board: inner } as unknown as Desk<'tower'>, { board: { ...inner, ...change } })
  expect(carry({ pegs: [[3, 2], [], [1]], moves: 1 })).toEqual(['drop 1'])
  expect(carry({ pegs: [[], [], [3, 2, 1]], moves: 7, done: true, flawless: 2 })).toEqual(['win 2'])
})

test('pipes', () => {
  const board = {
    number: 1,
    tiles: [1, 2, 3],
    reach: [0, null, null],
    turns: 0,
    rubber: 0,
    done: false,
  } as unknown as Desk<'pipes'>
  expect(heard('pipes', board, { turns: 1, reach: [0, 1, 2] })).toEqual(['twist', 'flow 2'])
  expect(heard('pipes', board, { turns: 1, reach: [null, null, null] })).toEqual(['twist', 'dry'])
})

test('sudoku and nonogram', () => {
  const grid = {
    number: 1,
    side: 4,
    status: 'playing',
    slips: 0,
    erasers: 0,
    digits: [0, 0],
    marks: null,
  } as unknown as Desk<'sudoku'>
  expect(heard('sudoku', grid, { digits: [0, 7] })).toEqual(['write 7'])
  expect(heard('sudoku', grid, { digits: [2, 7] })).toEqual(['fill 2'])
  expect(heard('sudoku', grid, { slips: 1 })).toEqual(['wrong'])

  const picture = {
    number: 1,
    side: 2,
    easel: null,
    status: 'playing',
    slips: 0,
    erasers: 0,
    cells: '    ',
    finished: [false, false],
  } as unknown as Desk<'nonogram'>
  expect(heard('nonogram', picture, { cells: ' #  ' })).toEqual(['paint 1'])
  expect(heard('nonogram', picture, { cells: ' -  ' })).toEqual(['cross'])
  expect(heard('nonogram', picture, { cells: ' #  ', finished: [true, false] })).toEqual(['line 1'])
  expect(heard('nonogram', picture, { status: 'won' })).toEqual(['win 4'])
  expect(heard('nonogram', { ...picture, easel: 3 }, { status: 'won' })).toEqual(['memory'])
})

test('arrows', () => {
  const arrow = (gone: boolean) => ({ gone })
  const board = {
    number: 1,
    arrows: [arrow(false), arrow(false)],
    chain: 1,
    longest: 1,
    bumps: 0,
    done: false,
  } as unknown as Desk<'arrows'>
  const sent = { arrows: [arrow(true), arrow(false)], chain: 2 }
  expect(heard('arrows', board, sent)).toEqual(['launch 2'])
  expect(heard('arrows', board, { bumps: 1 })).toEqual(['bump'])
  expect(heard('arrows', board, { bumps: 1, chain: 0 })).toEqual(['snap'])
  expect(heard('arrows', board, { ...sent, done: true, longest: 9 })).toEqual(['win 5'])
  expect(heard('arrows', board, { number: 2 })).toEqual(['deal'])
})

test('of all that happens at once, the greatest is heard', () => {
  const view = (change: object) =>
    ({
      build: { edition: 1, talents: [] },
      feats: { got: [] },
      offers: [{ upgrade: 'minesYield', level: 0, tool: false }],
      power: null,
      volume: null,
      mines: {},
      hooks: { number: 0, path: [] },
      ...change,
    }) as unknown as View
  const now = (change: object) => around(view({}), view(change)).map(({ effect }) => effect)
  const offers = [{ upgrade: 'minesYield', level: 1, tool: false }]
  expect(now({})).toEqual([])
  expect(now({ offers })).toEqual(['buy'])
  expect(now({ hooks: { number: 1, path: [0, 2] } })).toEqual(['signal'])
  expect(now({ offers: [{ upgrade: 'minesChord', level: 1, tool: true }] })).toEqual(['tool'])
  expect(now({ offers, feats: { got: ['myMachine'] } })).toEqual(['sticker'])
  expect(now({ offers, merge: {} })).toEqual(['arrival'])
  expect(now({ offers, build: { edition: 2, talents: [] } })).toEqual(['retrain'])
  expect(now({ offers, build: { edition: 2, talents: [] }, volume: { number: 2 } })).toEqual([
    'handover',
  ])
})
