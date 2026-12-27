import type { ArrowsPicture } from '../../engine/protocol'
import type { Palette } from '../../themes/types'
import { lattice } from '../../ui/draw'

const arms = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const

/** Draws a bot's board. A head has 16 added, and points away from its neck. */
export function paint(
  context: CanvasRenderingContext2D,
  { width, cells }: ArrowsPicture,
  size: number,
  look: Palette,
) {
  const rows = cells.length / width
  const { square, left, top } = lattice(context, size, width, rows, look)
  context.fillStyle = look.surface
  context.fillRect(left, top, square * width, square * rows)
  context.strokeStyle = context.fillStyle = look.games.arrows.accent
  context.lineCap = context.lineJoin = 'round'
  context.lineWidth = Math.max(1, square * 0.28)
  context.beginPath()
  const heads: [x: number, y: number, across: number, down: number][] = []
  cells.forEach((ends, cell) => {
    if (!ends) return
    const x = left + ((cell % width) + 0.5) * square
    const y = top + (Math.floor(cell / width) + 0.5) * square
    arms.forEach(([across, down], side) => {
      if (!(ends & (1 << side))) return
      context.moveTo(x, y)
      context.lineTo(x + (across * square) / 2, y + (down * square) / 2)
      if (ends & 16) heads.push([x, y, -across, -down])
    })
  })
  context.stroke()
  const half = square * 0.36
  context.beginPath()
  for (const [x, y, across, down] of heads) {
    context.moveTo(x + across * half, y + down * half)
    context.lineTo(x - across * half * 0.5 - down * half, y - down * half * 0.5 + across * half)
    context.lineTo(x - across * half * 0.5 + down * half, y - down * half * 0.5 - across * half)
    context.closePath()
  }
  context.fill()
}
