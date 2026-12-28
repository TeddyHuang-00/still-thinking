import type { ArrowView, Direction } from '../../engine/protocol'

const arrow = (heading: Direction, cells: number[], link = false): ArrowView => ({
  cells,
  heading,
  gone: false,
  tied: null,
  free: null,
  link,
})

/** Boards of four by four, one for each card about the rules, with how far their first
 * arrow has gone. */
export const lessons = [
  { arrows: [arrow('right', [6, 5, 9, 13]), arrow('right', [3, 2, 1, 0, 4, 8])], away: 1.35 },
  { arrows: [arrow('right', [5, 4, 8, 12]), arrow('down', [15, 11, 7, 3, 2])], away: 0 },
  {
    arrows: [
      arrow('right', [7, 6, 5]),
      arrow('up', [9, 13, 12], true),
      arrow('up', [10, 14, 15], true),
      arrow('left', [0, 1, 2]),
    ],
    away: 1.85,
  },
]
