/** What a square shows. The player's own crosses are guesses. */
export type Face = 'ink' | 'empty' | 'guess' | 'slip' | 'blank'

const faces: Record<string, Face> = { '#': 'ink', x: 'empty', '-': 'guess', '!': 'slip' }
export const readFace = (character: string): Face => faces[character] ?? 'blank'

/** How much room the clues of some lines need, counted in squares. */
export const ROOM = { digit: 0.36, gap: 0.24, row: 0.6 }

/** The lengths of the blocks in a row or column. Missing if the game keeps them back. */
export type Clue = number[] | null

/**
 * Room for the clues of nearly every picture of a size, so that the board stays in its
 * place when the next one comes. The numbers are how many blocks a line may have.
 */
const USUAL: Partial<Record<number, { beside: number; above: number }>> = {
  5: { beside: 3, above: 3 },
  8: { beside: 4, above: 4 },
  10: { beside: 5, above: 4 },
  15: { beside: 7, above: 6 },
}
const ones = (count = 1): Clue => Array.from({ length: count }, () => 1)

/** The clues of the rows and columns, and what others would need. */
const usually = (clues: Clue[]) => ({
  beside: [...clues, ones(USUAL[clues.length]?.beside)],
  above: [...clues, ones(USUAL[clues.length]?.above)],
})

/** The room beside the board that the longest clue of a row needs. */
export const beside = (clues: Clue[]) =>
  Math.max(
    ...usually(clues).beside.map((clue) =>
      (clue ?? [1]).reduce(
        (sum, block) => sum + ROOM.gap + ROOM.digit * String(block).length,
        ROOM.gap,
      ),
    ),
  )

/** The room above the board that the longest clue of a column needs. */
export const above = (clues: Clue[]) =>
  ROOM.gap + ROOM.row * Math.max(...usually(clues).above.map((clue) => clue?.length ?? 1))

/** Ink that is still missing, if either all rows or all columns tell. */
export function missing(clues: Clue[], cells: string): number | undefined {
  const half = clues.length / 2
  const told = [clues.slice(0, half), clues.slice(half)].find((lines) => !lines.includes(null))
  const ink = told?.flatMap((clue) => clue ?? []).reduce((sum, block) => sum + block, 0)
  const painted = Array.from(cells).filter((cell) => cell === '#').length
  return ink === undefined ? undefined : ink - painted
}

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
