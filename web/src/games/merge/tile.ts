/** Stands for a wild tile, which merges with others (see `slide::WILD`). */
export const WILD = 31

/** Whether a tile has swallowed another one. A wild tile becomes a number by that. */
export const grew = (before: number, after: number) =>
  after !== WILD && (before === WILD || after > before)

/** What a tile says, given its power of two. */
export const face = (power: number) => (power === WILD ? '★' : String(2 ** power))
