/** The notes that music and effects share, so that whatever happens fits the tune. */

/** Every page has another mode of the same seven notes. */
const SCALE = [0, 2, 4, 5, 7, 9, 11]
/** Any of these sound good together. */
const FIVE = [0, 2, 4, 7, 9]
const MIDDLE_C = 60

/** A new generation plays everything in another key. */
const KEYS = [0, 5, 3, -2, 1, -4, -1]
export const keyOf = (generation: number) => KEYS[(generation - 1) % KEYS.length]!

const step = (scale: number[], at: number) =>
  MIDDLE_C + 12 * Math.floor(at / scale.length) + scale.at(at % scale.length)!

/** The white key some steps above middle C. */
export const white = (at: number) => step(SCALE, at)
/** Goes up more quickly, and never clashes. */
export const five = (at: number) => step(FIVE, at)
