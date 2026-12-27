import { shellWords as say } from '../text/shell'
import { refuse } from './reply'

const LETTERS = 26
const A = 'a'.charCodeAt(0)

/** The name of a column, such as `c`. After `z` comes `aa`. */
export const column = (x: number): string =>
  x < LETTERS
    ? String.fromCharCode(A + x)
    : column(Math.floor(x / LETTERS) - 1) + column(x % LETTERS)

export const cellName = (cell: number, width: number) =>
  `${column(cell % width)}${Math.floor(cell / width) + 1}`

/** The number of a column by its name. */
export const columnAt = (name: string) =>
  Array.from(name.toLowerCase()).reduce(
    (sum, letter) => sum * LETTERS + letter.charCodeAt(0) - A + 1,
    0,
  ) - 1

export interface Grid {
  width: number
  height: number
}

function place(word: string, { width, height }: Grid): [x: number, y: number] {
  const letters = /[a-z]+/i.exec(word)?.[0]
  const digits = /\d+/.exec(word)?.[0]
  // Some like to say the row first.
  const whole = `${letters}${digits}` === word || `${digits}${letters}` === word
  if (!letters || !digits || !whole)
    return refuse(say.notACell(word, cellName(width + 2, width + 1)))
  const [x, y] = [columnAt(letters), Number(digits) - 1]
  if (x >= width || y < 0 || y >= height) {
    return refuse(say.outside(word, cellName(width * height - 1, width)))
  }
  return [x, y]
}

/** A single cell, such as `c4`. */
export function cellAt(word: string | undefined, grid: Grid): number {
  if (!word) return refuse(say.needsCell('c4'))
  const [x, y] = place(word, grid)
  return y * grid.width + x
}

/** Every cell of a list that may hold areas, such as `c4 a1:b3`. */
export function cellsAt(words: string[], grid: Grid): number[] {
  if (words.length === 0) return refuse(say.needsCell('c4'))
  const cells = words
    .flatMap((word) => word.split(','))
    .filter((word) => word !== '')
    .flatMap((word) => {
      const [from, to, ...more] = word.split(':')
      if (to === undefined) return [cellAt(from, grid)]
      if (more.length > 0) return refuse(say.notACell(word, 'a1:c3'))
      const [[x1, y1], [x2, y2]] = [place(from!, grid), place(to, grid)]
      const [left, right] = [Math.min(x1, x2), Math.max(x1, x2)]
      const [top, bottom] = [Math.min(y1, y2), Math.max(y1, y2)]
      return Array.from({ length: bottom - top + 1 }, (_, y) =>
        Array.from({ length: right - left + 1 }, (_, x) => (top + y) * grid.width + left + x),
      ).flat()
    })
  return [...new Set(cells)]
}
