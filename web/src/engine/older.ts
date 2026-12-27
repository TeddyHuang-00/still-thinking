/**
 * Brings saves from older versions of the game up to date. This is fetched only for
 * players who come back with such a save.
 *
 * When the format changes, raise `VERSION` in `crates/engine/src/save.rs` and add the
 * step from the version before to `STEPS`. Never change a step that has been released.
 */

/** Whatever some version of the game had saved, so nothing about it is certain. */
export type Game = any

export type Save = { version: number; game: Game }

/** What to do with a game from each version to get to the next one. */
export type Steps = Record<number, (game: Game) => Game>

const STEPS: Steps = {}

export function upgrade(save: Save, version: number, steps: Steps = STEPS): Save {
  let { version: at, game } = save
  for (; at < version; at++) {
    const step = steps[at]
    if (!step) throw new Error(`nothing leads on from version ${at}`)
    game = step(game)
  }
  return { version: at, game }
}
