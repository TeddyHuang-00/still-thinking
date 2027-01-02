import type { Absence, Action, PlayerBoard, RecordsView, SnakeDesk, View } from './pkg/engine'

export type { Absence, Action, RecordsView, SnakeDesk, View }
export type {
  ArrowsMove,
  ArrowsPicture,
  ArrowsSize,
  ArrowsView,
  ArrowView,
  BuildView,
  Carry,
  CrewBoards,
  Density,
  Direction,
  Feat,
  FeatsView,
  Finished,
  GameId,
  Guess,
  Hook,
  HookEffect,
  HookEvent,
  HooksView,
  LifeMove,
  LifeView,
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
  PasswordMove,
  PasswordView,
  Perk,
  PipesMove,
  PipesPicture,
  PipesSize,
  PipesView,
  Plug,
  PowerView,
  QueueView,
  ReversiMove,
  ReversiView,
  SetView,
  Side,
  Skill,
  SnakeMove,
  Speed,
  Stock,
  Style,
  SudokuMove,
  SudokuSize,
  SudokuView,
  Surge,
  Talent,
  TalentView,
  Tally,
  Technique,
  Tile,
  TowerDesk,
  TowerMove,
  Upgrade,
  VolumeView,
} from './pkg/engine'

/** Why a save can't be opened. The engine uses the same words. */
export type SaveProblem = 'notASave' | 'damaged' | 'tooOld' | 'tooNew' | 'unavailable' | 'storage'

/** What tells two saves apart. */
export interface Progress {
  generation: number
  version: number
  parameters: number
  /** Seconds with the game open, and seconds of play by hand. */
  open: number
  played: number
  moves: number
  /** The last play time in milliseconds since 1970, if the save has a usable date. */
  at: number | null
}

export interface Comparison {
  here: Progress
  there: Progress
}

export type PreviewReply = Comparison | { problem: SaveProblem }

/** How the copy of the save in a file of the player's is doing. */
export type FileState =
  /** `problem` if the player has picked one that holds something else, or can't be used. */
  | { is: 'none'; problem?: SaveProblem | 'unusable' }
  /** The browser wants the player to allow it again. */
  | { is: 'asleep'; file: string; handle: FileSystemFileHandle }
  | { is: 'kept'; file: string; at: number }
  /** Somebody else has written there. Nothing is copied until the player decides. */
  | ({ is: 'differs'; file: string } & Comparison)
  /** It is gone, or can't be read or written. */
  | { is: 'lost'; file: string; problem?: SaveProblem }

/** Sent to the worker. Requests with an answer carry a port to reply on. */
export type Request =
  | { type: 'act'; action: Action }
  /** Desk in this tab. The progress page has none. */
  | { type: 'attend'; board: PlayerBoard | null }
  /** Whether anybody is looking at the snake, which is shown step by step. */
  | { type: 'watch'; on: boolean }
  /** Fetch the statistics once, without following the clock. */
  | { type: 'snapshot' }
  /** Whether anybody is reading the statistics. */
  | { type: 'count'; on: boolean }
  /** Play here, and stop the tab that has the game open. */
  | { type: 'takeOver' }
  /** Discard the current save and begin again. */
  | { type: 'startOver' }
  | { type: 'export' }
  | { type: 'preview'; text: string }
  | { type: 'import'; text: string }
  /** Copy the save to this file from now on. */
  | { type: 'link'; handle: FileSystemFileHandle }
  | { type: 'unlink' }
  /** Whether the page is out of sight. It may be about to close then. */
  | { type: 'hidden'; on: boolean }
  /** Go on with the game in this browser, or with the one in the file. */
  | { type: 'settle'; keep: 'here' | 'there' }

export type Update =
  /**
   * The parts of the view that have changed, or all of them `anew` if another game has
   * begun, rather than the same one gone on.
   */
  | { type: 'view'; parts: Partial<View>; anew?: boolean; played?: Action }
  /** Completes an input without crediting a move or dismissing a tip. */
  | { type: 'refused'; action: Action }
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
  | { type: 'file'; state: FileState }
  /** Whether the browser stores the game. Progress won't be kept while it refuses. */
  | { type: 'saving'; on: boolean }
  /** A required download failed before this game could open. */
  | { type: 'missing' }
  /** The engine failed. The last save predates the failure, so it is still good. */
  | { type: 'crashed'; reason: string }

/** The request outlived the tab's ownership of the save. */
export type Inactive = { problem: 'inactive' }
export type ExportReply = { text: string }
export type ImportReply = { problem?: SaveProblem }
