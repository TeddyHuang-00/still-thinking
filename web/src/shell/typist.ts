import { engine } from '../engine/client.svelte'
import { games } from '../engine/games'
import type { Action, GameId, View } from '../engine/protocol'

const gameOf = (action: Action): GameId | undefined =>
  typeof action === 'object' ? games.find((game) => game in action) : undefined

const startsAnew = (move: unknown) =>
  move === 'new' || (typeof move === 'object' && move !== null && 'new' in move)

/** Whether a board of this game is solved. Two games just go on until they end. */
function solved(view: View, game: GameId): boolean {
  switch (game) {
    case 'mines':
    case 'sudoku':
    case 'nonogram':
      return view[game]?.status === 'won'
    case 'tower':
      return view.tower?.board.done ?? false
    case 'pipes':
      return view.pipes?.done ?? false
    case 'arrows':
      return view.arrows?.done ?? false
    default:
      return false
  }
}

/** Notices who solves a board with nothing but commands. */
class Typist {
  #typing = false
  /** The board of each game that was played so far only by typing. */
  readonly #boards = new Map<GameId, { number: number; moves: number }>()
  /** Boards that somebody has touched in another way. */
  readonly #touched = new Map<GameId, number>()

  /** Runs something that was typed. */
  follow<Result>(run: () => Result): Result {
    this.#typing = true
    try {
      return run()
    } finally {
      this.#typing = false
    }
  }

  hear(action: Action) {
    const game = gameOf(action)
    const number = game && numberOf(engine.view, game)
    if (!game || number === undefined) return
    if (startsAnew((action as Record<string, unknown>)[game])) return
    if (!this.#typing) this.#touched.set(game, number)
    else if (this.#touched.get(game) !== number) {
      const before = this.#boards.get(game)
      const moves = before?.number === number ? before.moves + 1 : 1
      this.#boards.set(game, { number, moves })
    }
  }

  look(view: View) {
    for (const [game, { number }] of this.#boards) {
      if (numberOf(view, game) !== number || !solved(view, game)) continue
      this.#boards.delete(game)
      // A copilot may have done the work.
      const helped = view.helping[games.indexOf(game)] && engine.level(`${game}Helper`) > 0
      if (this.#touched.get(game) !== number && !helped) engine.achieve('typist')
    }
  }
}

/** Of the board that a game shows, counted from the first one ever. */
export function numberOf(view: View | undefined, game: GameId): number | undefined {
  const desk = view?.[game]
  if (!desk) return
  return 'number' in desk ? desk.number : desk.board.number
}

export const typist = new Typist()
engine.onact.push((action) => typist.hear(action))
