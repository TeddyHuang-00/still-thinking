/** What a board looks like at one moment. */
export interface Look {
  /** Which board it is. */
  number: number
  width: number
  /** One character for each square (see `readCell`). */
  faces: string
}

/** A change that spreads over the board. */
export interface Wave {
  /** The squares that changed, and what they looked like before. */
  covers: { square: number; face: string }[]
  /** The square in whose middle it starts. */
  start: number
  /** How far it has to go, counted in squares. */
  reach: number
  /** In milliseconds. */
  duration: number
}

/** Milliseconds to cross a square, and for a whole wave at least and at most. */
const BY_HAND = { square: 20, least: 120, most: 380 }
/** Nobody waits for what happens by itself, so it may take its time. */
const BY_ITSELF = { square: 38, least: 180, most: 720 }

/** How wide the edge of a wave is, counted in squares. */
export const EDGE = 1.5
/** From the middle of a square to its corner. */
const CORNER = Math.SQRT1_2

/**
 * The wave in which one look turns into the next, if anything changed. It starts
 * at `touched` if the player's last move led to it, and otherwise in the middle.
 */
export function spread(from: Look, to: Look, touched?: number): Wave | undefined {
  // New boards are covered from the start, whatever the last one looked like.
  const laidOut = from.number !== to.number || from.faces.length !== to.faces.length
  const old = laidOut ? '.'.repeat(to.faces.length) : from.faces
  const covers = Array.from(old, (face, square) => ({ square, face })).filter(
    ({ square, face }) => face !== to.faces[square],
  )
  if (covers.length === 0) return undefined

  const place = (square: number) => [square % to.width, Math.floor(square / to.width)] as const
  const distance = (square: number, x: number, y: number) =>
    Math.hypot(place(square)[0] - x, place(square)[1] - y)
  const nearest = (x: number, y: number) =>
    covers
      .map(({ square }) => square)
      .reduce((best, square) => (distance(square, x, y) < distance(best, x, y) ? square : best))
  const middle = (axis: 0 | 1) =>
    covers.reduce((sum, { square }) => sum + place(square)[axis], 0) / covers.length

  // A move changes its own square or, on a number, those next to it.
  const byHand =
    touched !== undefined && !laidOut && distance(nearest(...place(touched)), ...place(touched)) < 2
  const start = byHand ? touched : nearest(middle(0), middle(1))
  const farthest = Math.max(...covers.map(({ square }) => distance(square, ...place(start))))
  const reach = farthest + CORNER + EDGE
  const { square, least, most } = byHand ? BY_HAND : BY_ITSELF
  const duration = Math.min(Math.max(reach * square, least), most)
  return { covers, start, reach, duration: Math.round(duration) }
}
