import type { Palette } from '../themes/types'

/** Whole pixels keep the lines between squares sharp. */
export interface Lattice {
  square: number
  left: number
  top: number
}

/** Draws a frame and an empty grid in the middle of a square canvas. */
export function lattice(
  context: CanvasRenderingContext2D,
  size: number,
  columns: number,
  rows: number,
  look: Palette,
): Lattice {
  const frame = Math.max(2, Math.round(size / 60))
  const square = Math.floor((size - 2 * frame) / Math.max(columns, rows))
  const [width, height] = [square * columns, square * rows]
  const left = Math.floor((size - width) / 2)
  const top = Math.floor((size - height) / 2)
  context.fillStyle = look.outline ?? look.text
  context.fillRect(left - frame, top - frame, width + 2 * frame, height + 2 * frame)
  context.fillStyle = look.line
  context.fillRect(left, top, width, height)
  return { square, left, top }
}

/** Fills one square of a grid, leaving the line around it. */
export function fill(
  context: CanvasRenderingContext2D,
  { square, left, top }: Lattice,
  column: number,
  row: number,
  colour: string,
  opacity = 1,
) {
  const gap = square > 6 ? 1 : 0
  context.globalAlpha = opacity
  context.fillStyle = colour
  context.fillRect(left + column * square, top + row * square, square - gap, square - gap)
  context.globalAlpha = 1
}
