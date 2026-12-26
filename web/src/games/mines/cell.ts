/** One square of a Minesweeper board, as far as the player may know. */
export type Cell =
  /** Glittering squares are safe, and pay when they are dug. */
  | { kind: 'covered'; glitter?: boolean }
  | { kind: 'flag' }
  | { kind: 'open'; near: number }
  | { kind: 'mine' }
  | { kind: 'exploded' }
  | { kind: 'wrongFlag' }

/** Stands for a glittering square, which the engine lists apart. */
export const GLITTER = 'G'

/** The same square is always the same object, so that only changes are drawn. */
const cells: Record<string, Cell> = {
  '.': { kind: 'covered' },
  [GLITTER]: { kind: 'covered', glitter: true },
  F: { kind: 'flag' },
  '*': { kind: 'mine' },
  X: { kind: 'exploded' },
  W: { kind: 'wrongFlag' },
}
for (let near = 0; near <= 8; near++) cells[near] = { kind: 'open', near }

/** Reads one character of the engine's board picture (see `Board::picture`). */
export const readCell = (character: string): Cell => cells[character]!
