/** Stands for a wild tile, which merges with others (see `slide::WILD`). */
export const WILD = 31

/** What a tile says, given its power of two. */
export const face = (power: number) => (power === WILD ? '★' : String(2 ** power))
