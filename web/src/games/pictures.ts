import type { CrewBoards, GameId, View } from '../engine/protocol'
import type { Picture } from '../ui/miniature'
import * as arrows from './arrows/picture'
import * as merge from './merge/picture'
import * as mines from './mines/picture'
import * as nonogram from './nonogram/picture'
import * as pipes from './pipes/picture'
import * as snake from './snake/picture'
import * as sudoku from './sudoku/picture'
import * as tower from './tower/picture'

interface Depicted<Board> {
  /** What there is to draw of a board. */
  picture: (board: Board) => Picture
  /** The board of the player, in the same shape as those of the bots, once there is one. */
  own: (view: View) => Board | undefined
  /** What a number on one of its squares means to a theme, if not itself. */
  read?: (key: number) => unknown
}

const all: { [Game in GameId]: Depicted<CrewBoards[Game][number]> } = {
  mines,
  merge,
  tower,
  snake,
  sudoku,
  pipes,
  nonogram,
  arrows,
}

/** How small boards of a game are drawn. */
export const pictures = all as Record<GameId, Depicted<unknown>>
