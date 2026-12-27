import type { Absence, Action, RecordsView, SnakeDesk, View } from './pkg/engine'

export type { Absence, Action, RecordsView, SnakeDesk, View }
export type {
  BuildView,
  Carry,
  Density,
  Direction,
  Feat,
  FeatsView,
  Finished,
  GameId,
  MergeDesk,
  MergeMove,
  MinesMove,
  MinesPicture,
  MinesSize,
  MinesStatus,
  MinesView,
  NonogramMove,
  NonogramSize,
  NonogramView,
  Offer,
  Perk,
  PipesMove,
  PipesPicture,
  PipesSize,
  PipesView,
  Plug,
  PowerView,
  QueueView,
  SetView,
  SnakeMove,
  Speed,
  Stock,
  SudokuMove,
  SudokuSize,
  SudokuView,
  Surge,
  Talent,
  Tally,
  Technique,
  Tile,
  TowerDesk,
  TowerMove,
  Upgrade,
  VolumeView,
} from './pkg/engine'

/** Why a save can't be opened. The engine uses the same words. */
export type SaveProblem = 'notASave' | 'damaged' | 'tooOld' | 'tooNew'

/** Sent to the worker. Requests with an answer carry a port to reply on. */
export type Request =
  | { type: 'act'; action: Action }
  /** Whether anybody is looking at the snake, which is shown step by step. */
  | { type: 'watch'; on: boolean }
  /** Whether anybody is reading the statistics. */
  | { type: 'count'; on: boolean }
  /** Play here, and stop the tab that has the game open. */
  | { type: 'takeOver' }
  /** Discard the current save and begin again. */
  | { type: 'startOver' }
  | { type: 'export' }
  | { type: 'import'; text: string }

export type Update =
  /** `anew` if another game has begun, rather than the same one gone on. */
  | { type: 'view'; view: View; anew?: boolean }
  /** A snake moves more often than views are sent. */
  | { type: 'snake'; snake: SnakeDesk }
  /** The statistics, for as long as somebody is reading them. */
  | { type: 'records'; records: RecordsView }
  /** What the bots did while the game was closed. */
  | { type: 'absence'; absence: Absence }
  /** Another tab has the game open, so this one must not write saves. */
  | { type: 'elsewhere' }
  /** There is a save but it can't be opened. It is left untouched. */
  | { type: 'unreadable'; problem: SaveProblem; text: string }
  /** The browser refuses to store anything, so progress won't be kept. */
  | { type: 'notSaving' }
  /** The engine failed. The last save predates the failure, so it is still good. */
  | { type: 'crashed' }

export type ExportReply = { text: string }
export type ImportReply = { problem?: SaveProblem }
