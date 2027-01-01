import { engine } from './client.svelte'
import type { GameId, View } from './protocol'

type Board<G extends GameId> =
  NonNullable<View[G]> extends { board: infer B } ? B : NonNullable<View[G]>

/** The last tile has to stay on the board. */
export const canSmash = (board: Board<'merge'>) => board.hammers > 0 && board.tiles.length > 1

/** What would be lost by starting over. Buttons, keyboard and shell share this decision. */
const started: { [G in GameId]: (board: Board<G>) => boolean } = {
  mines: (board) => board.status === 'playing' || (board.status === 'fresh' && board.flags > 0),
  merge: (board) => board.tiles.length > 0 && (!board.stuck || board.undos > 0 || canSmash(board)),
  tower: (board) => !board.done && board.moves > 0,
  snake: ({ status }) => status !== 'fresh' && status !== 'crashed' && status !== 'full',
  sudoku: (board) => board.status === 'playing' && board.started,
  pipes: (board) => !board.done && board.turns > 0,
  // A manual cross or an incorrect square is work, even before the first painted square.
  nonogram: (board) => board.status === 'playing' && /[#!-]/.test(board.cells),
  arrows: (board) => !board.done && board.arrows.some(({ gone }) => gone),
}

export function inProgress<G extends GameId>(game: G, board: Board<G>): boolean {
  return started[game](board) || engine.pending(game)
}
