import type { PipesPicture } from '../../engine/protocol'
import type { Palette } from '../../themes/types'
import { fill, lattice } from '../../ui/draw'
import { sides } from './turns'

const arms = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const

/** Draws a bot's board. Tiles that carry water have 16 added. */
export function paint(
  context: CanvasRenderingContext2D,
  { width, tiles }: PipesPicture,
  size: number,
  look: Palette,
) {
  const grid = lattice(context, size, width, tiles.length / width, look)
  const { square, left, top } = grid
  tiles.forEach((_, cell) =>
    fill(context, grid, cell % width, Math.floor(cell / width), look.surface),
  )
  context.lineCap = 'round'
  context.lineWidth = Math.max(1.5, square * 0.3)
  // Water last, so that it is on top where it meets a dry pipe.
  for (const wet of [0, 16]) {
    context.strokeStyle = wet ? look.games.pipes.accent : look.textSoft
    context.beginPath()
    tiles.forEach((tile, cell) => {
      if ((tile & 16) !== wet) return
      const x = left + ((cell % width) + 0.5) * square
      const y = top + (Math.floor(cell / width) + 0.5) * square
      arms.forEach(([across, down], side) => {
        if (!(tile & sides[side]!)) return
        context.moveTo(x, y)
        context.lineTo(x + (across * square) / 2, y + (down * square) / 2)
      })
    })
    context.stroke()
  }
}
