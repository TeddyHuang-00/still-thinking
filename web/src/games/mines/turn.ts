interface Room {
  width: number
  height: number
}

/** Larger squares would look clumsy. In pixels, like all sizes here. */
const LARGEST = 46
/** On its side, a board only helps if its squares stay easy to hit. */
const SMALLEST = 24

/** The largest squares with which a whole board can be seen at once. */
const fit = (columns: number, rows: number, room: Room) =>
  Math.min(room.width / columns, room.height / rows, LARGEST)

/**
 * Whether a board is better shown on its side. All boards are tall, which suits
 * phones, but a wide page has room for larger squares the other way around.
 */
export function isTurned(width: number, height: number, room: Room): boolean {
  const turned = fit(height, width, room)
  return turned >= SMALLEST && turned > fit(width, height, room)
}
