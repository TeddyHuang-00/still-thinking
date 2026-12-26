import type { Palette } from '../../themes/types'

/** Draws a bot's tower, given the disks on each peg from the bottom up. */
export function paint(
  context: CanvasRenderingContext2D,
  pegs: number[][],
  size: number,
  look: Palette,
) {
  const tallest = Math.max(...pegs.flat())
  const width = size / pegs.length
  const floor = Math.round(size * 0.94)
  const height = Math.floor(Math.min((size * 0.8) / tallest, size / 9))
  const line = Math.max(2, Math.round(size / 50))
  context.fillStyle = look.text
  context.fillRect(0, floor, size, line)
  pegs.forEach((disks, index) => {
    const middle = (index + 0.5) * width
    context.fillStyle = look.line
    context.fillRect(Math.round(middle - line / 2), size * 0.1, line, floor - size * 0.1)
    disks.forEach((disk, level) => {
      const across = Math.round(width * (0.25 + (0.7 * disk) / tallest))
      const [x, y] = [Math.round(middle - across / 2), floor - (level + 1) * height]
      context.fillStyle = look.surface
      context.fillRect(x, y, across, height - 1)
      context.fillStyle = look.games.tower.accent
      context.globalAlpha = disk % 2 === 1 ? 1 : 0.5
      context.fillRect(x, y, across, height - 1)
      context.globalAlpha = 1
    })
  })
}
