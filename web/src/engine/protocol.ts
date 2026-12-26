import type { Action, View } from './pkg/engine'

export type { Action, View }
export type { MinesMove, MinesSize, MinesStatus, MinesView } from './pkg/engine'

/** Sent to the worker. Requests with an answer carry a port to reply on. */
export type Request =
  | { type: 'act'; action: Action }
  /** Play here, and stop the tab that has the game open. */
  | { type: 'takeOver' }
  /** Discard the current save and begin again. */
  | { type: 'startOver' }
  | { type: 'export' }
  | { type: 'import'; text: string }

export type Update =
  | { type: 'view'; view: View }
  /** Another tab has the game open, so this one must not write saves. */
  | { type: 'elsewhere' }
  /** There is a save but it can't be opened. It is left untouched. */
  | { type: 'unreadable'; reason: string; text: string }
  /** The browser refuses to store anything, so progress won't be kept. */
  | { type: 'notSaving' }
  /** The engine failed. The last save predates the failure, so it is still good. */
  | { type: 'crashed' }

export type ExportReply = { text: string }
export type ImportReply = { error?: string }
