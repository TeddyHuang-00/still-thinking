import type { GameId, Plug, Stock } from './protocol'

/** Every game, in the order that the engine lists them. */
export const games: GameId[] = [
  'mines',
  'merge',
  'tower',
  'snake',
  'sudoku',
  'pipes',
  'nonogram',
  'arrows',
]

/** Everything that can be plugged in, in the order that the engine lists it. */
export const plugs: Plug[] = [
  'mines',
  'merge',
  'tower',
  'hand',
  'sudoku',
  'pipes',
  'nonogram',
  'arrows',
]

/** What each game makes. */
export const makes: Record<GameId, keyof Stock> = {
  mines: 'ore',
  merge: 'alloy',
  tower: 'hours',
  snake: 'charge',
  sudoku: 'insight',
  pipes: 'flow',
  nonogram: 'plates',
  arrows: 'signals',
}

/** The game that makes each resource, which lends it its colour. */
export const madeBy = Object.fromEntries(games.map((game) => [makes[game], game])) as Record<
  keyof Stock,
  GameId
>
