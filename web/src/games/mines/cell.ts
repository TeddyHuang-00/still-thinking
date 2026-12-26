/** One square of a Minesweeper board, as far as the player may know. */
export type Cell =
  /** Glittering squares are safe, and pay when they are dug. */
  | { kind: 'covered'; glitter?: boolean }
  | { kind: 'flag' }
  | { kind: 'open'; near: number }
  | { kind: 'mine' }
  | { kind: 'exploded' }
  | { kind: 'wrongFlag' }

/** Reads one character of the engine's board picture (see `Board::picture`). */
export function readCell(character: string): Cell {
  switch (character) {
    case '.':
      return { kind: 'covered' }
    case 'F':
      return { kind: 'flag' }
    case '*':
      return { kind: 'mine' }
    case 'X':
      return { kind: 'exploded' }
    case 'W':
      return { kind: 'wrongFlag' }
    default:
      return { kind: 'open', near: Number(character) }
  }
}
