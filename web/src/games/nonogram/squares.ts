/** What a square shows. The player's own crosses are guesses. */
export type Face = 'ink' | 'empty' | 'guess' | 'slip' | 'blank'

const faces: Record<string, Face> = { '#': 'ink', x: 'empty', '-': 'guess', '!': 'slip' }
export const readFace = (character: string): Face => faces[character] ?? 'blank'

/** How much room the clues of some lines need, counted in squares. */
export const ROOM = { digit: 0.36, gap: 0.24, row: 0.6 }

/** The room beside the board that the longest clue of a row needs. */
export const beside = (clues: number[][]) =>
  Math.max(
    ...clues.map((clue) =>
      clue.reduce((sum, block) => sum + ROOM.gap + ROOM.digit * String(block).length, ROOM.gap),
    ),
  )

/** The room above the board that the longest clue of a column needs. */
export const above = (clues: number[][]) =>
  ROOM.gap + ROOM.row * Math.max(...clues.map((clue) => clue.length))

/** Ink that is still missing. */
export const missing = (rows: number[][], cells: string) =>
  rows.flat().reduce((sum, block) => sum + block, 0) -
  Array.from(cells).filter((cell) => cell === '#').length

/** Draws a picture as a path in which each square is 1 by 1. */
export function outline(cells: string): string {
  const side = Math.sqrt(cells.length)
  let way = ''
  for (let row = 0; row < side; row++) {
    const line = cells.slice(row * side, (row + 1) * side)
    for (const run of line.matchAll(/#+/g))
      way += `M${run.index} ${row}h${run[0].length}v1h-${run[0].length}z`
  }
  return way
}
