import type { GameId, Stock } from './protocol'

/** Every game, in the order that the engine lists them. */
export const games: GameId[] = ['mines', 'merge', 'tower', 'snake']

/** What each game makes. */
export const makes: Record<GameId, keyof Stock> = {
  mines: 'ore',
  merge: 'alloy',
  tower: 'hours',
  snake: 'charge',
}

/** The game that makes each resource, which lends it its colour. */
export const madeBy = Object.fromEntries(games.map((game) => [makes[game], game])) as Record<
  keyof Stock,
  GameId
>
