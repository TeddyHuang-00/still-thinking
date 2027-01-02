import type { Action, GameId, Plug, Stock } from './protocol'

/** Games that make nothing of their own and lean on all the others. */
export type Guest = 'password' | 'reversi' | 'life'

export type Play = GameId | Guest

export type PageId = Play | 'progress'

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

/** Those that make nothing, in the order in which they come. */
export const guests: Guest[] = ['password', 'reversi', 'life']

export const isGame = (page: string): page is GameId => games.some((game) => game === page)

/** The same board, in the engine's regular/guest distinction. */
export const playerBoard = (game: Play) => (isGame(game) ? { game } : game)

/** Moves that can put work on an untouched board. Excludes new boards,
 * settings, banking, undo and pause. */
export function playing(action: Action): GameId | undefined {
  if (typeof action !== 'object') return
  const [name, move] = Object.entries(action)[0]!
  if (isGame(name) && typeof move === 'object' && !('new' in move) && !('speed' in move))
    return name
}

/** Charge powers the seven other regular games. */
export const canBoost = (game: Play) => isGame(game) && game !== 'snake'

/** The colour of a page. Who makes nothing has none, and is as plain as the text. */
export const accentOf = (page: PageId) => (isGame(page) ? `var(--${page}-accent)` : 'var(--text)')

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
