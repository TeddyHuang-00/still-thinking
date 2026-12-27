/** The notes of the effects, and how they are made to fit the music. */

/** Any of these sound good together. */
const FIVE = [0, 2, 4, 7, 9]
const MIDDLE_C = 60

/** A new generation plays everything in another key. */
const KEYS = [0, 5, 3, -2, 1, -4, -1]
export const keyOf = (generation: number) => KEYS[(generation - 1) % KEYS.length]!

/** The note some steps above middle C, of those five. */
export const five = (at: number) =>
  MIDDLE_C + 12 * Math.floor(at / FIVE.length) + FIVE.at(at % FIVE.length)!

/** Moves a pitch that would rub against a chord to the note of the chord beside it. */
export function fitted(pitch: number, chord: readonly number[]): number {
  const has = (pitch: number) => chord.includes(((pitch % 12) + 12) % 12)
  return [pitch, pitch - 1, pitch + 1].find(has) ?? pitch
}
