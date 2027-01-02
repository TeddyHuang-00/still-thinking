import type { Box, Pen } from '../ui/miniature'

/** Shapes that the miniatures of several themes have in common, each in a square of 10 by 10. */

/** Lines between all squares of a board. */
export function lines(pen: Pen, columns: number, rows: number, colour: string, width = 1) {
  const thin = (width * 10) / pen.pixels
  for (let at = 1; at < columns; at++) {
    pen.box({ x: at * 10 - thin, y: 0, width: thin, height: rows * 10 }, colour)
  }
  for (let at = 1; at < rows; at++) {
    pen.box({ x: 0, y: at * 10 - thin, width: columns * 10, height: thin }, colour)
  }
}

/** A square that keeps a pixel away from its neighbours, or two if it is large. */
export function tile(pen: Pen, paint: string | CanvasGradient, round = 0, alpha = 1) {
  const thin = 10 / pen.pixels
  const side = 10 - (pen.fine ? 2 : 1) * thin
  const start = pen.fine ? thin : 0
  pen.box({ x: start, y: start, width: side, height: side }, paint, round, alpha)
}

/** A place for a board that has no frame of its own. */
export function tray(pen: Pen, columns: number, rows: number, paint: string, round = 5) {
  pen.box(around(pen, columns, rows, 2), paint, (round * 10) / pen.pixels)
}

/** The box around a whole board, and so many pixels more. */
export function around(pen: Pen, columns: number, rows: number, pixels = 0): Box {
  const more = (pixels * 10) / pen.pixels
  return { x: -more, y: -more, width: columns * 10 + 2 * more, height: rows * 10 + 2 * more }
}

/** The player put a flag on a safe square. Visible only after a loss. */
export function crossOut(pen: Pen, colour: string) {
  pen.line('M2.2 2.2L7.8 7.8M7.8 2.2L2.2 7.8', colour, 1, { cap: 'round' })
}

/** A flag that waves to the right. */
export const flag = { pole: 'M3.3 1.6V8.8', pennant: 'M3.3 1.5L8.2 3.5L3.3 5.4Z' }

/** How large the letters on a tile may be. */
export const fitting = (label: string, largest: number, wide: number) =>
  Math.min(largest, wide / label.length)

/** The label of a tile, which may be a wild one. */
export const labelOf = (power?: number) => (power ? String(2 ** power) : '★')

/** Dots at the corners of a grid within a box. */
export function dots(
  pen: Pen,
  { x, y, width, height }: Box,
  colour: string,
  apart: number,
  radius: number,
  alpha = 1,
) {
  const shape = new Path2D()
  const [across, down] = [Math.floor(width / apart), Math.floor(height / apart)]
  const left = x + (width - (across - 1) * apart) / 2
  const top = y + (height - (down - 1) * apart) / 2
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const [cx, cy] = [left + column * apart, top + row * apart]
      shape.moveTo(cx + radius, cy)
      shape.arc(cx, cy, radius, 0, 2 * Math.PI)
    }
  }
  pen.fill(shape, colour, alpha)
}

/** Slanting lines within a box. */
export function hatch(
  pen: Pen,
  { x, y, width, height }: Box,
  colour: string,
  apart: number,
  thick: number,
) {
  const { context } = pen
  context.save()
  context.beginPath()
  context.rect(x, y, width, height)
  context.clip()
  const shape = new Path2D()
  for (let at = -height; at < width; at += apart) {
    shape.moveTo(x + at, y + height)
    shape.lineTo(x + at + height, y)
  }
  pen.line(shape, colour, thick)
  context.restore()
}

/** Four squares in the size of a character that is half as bright. */
export function dither(pen: Pen, box: Box, colour: string, size: number, share = 0.5) {
  const shape = new Path2D()
  for (let row = 0; row * size < box.height - 0.01; row++) {
    for (let column = 0; column * size < box.width - 0.01; column++) {
      const [even, first] = [row % 2 === 0, column % 2 === 0]
      const lit = share === 0.5 ? even === first : share < 0.5 ? even && first : even || first
      if (!lit) continue
      const [x, y] = [column * size, row * size]
      shape.rect(
        box.x + x,
        box.y + y,
        Math.min(size, box.width - x),
        Math.min(size, box.height - y),
      )
    }
  }
  pen.fill(shape, colour)
}

export const whole: Box = { x: 0, y: 0, width: 10, height: 10 }
