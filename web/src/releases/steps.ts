/** Whatever some version of the game had saved, so nothing about it is certain. */
export type Game = any

export type Save = { version: number; game: Game }

/** Turns a game from the version before into one of this version. */
export type Step = (game: Game) => Game

/** How to get to each version from the one before. */
export type Steps = (version: number) => Promise<Step | undefined>

/** A step couldn't be fetched, which says nothing about the save. */
export class Unreachable extends Error {}

const files = import.meta.glob<{ default: Step }>('./*/step.ts')

/** Not every version changes the format. */
const released: Steps = async (version) => {
  const load = files[`./${version}/step.ts`]
  if (!load) return
  try {
    return (await load()).default
  } catch (error) {
    throw new Unreachable(String(error))
  }
}

/** Brings a save from any version up to date, one step after another. */
export async function upgrade(save: Save, version: number, steps = released): Promise<Save> {
  let { version: at, game } = save
  if (at < 1) throw new Error(`there never was a version ${at}`)
  while (at < version) {
    at++
    const step = await steps(at)
    if (step) game = step(game)
  }
  return { version: at, game }
}

/** Turns an older save into one that the engine can read. Leaves everything else alone. */
export async function upToDate(text: string, version: number, steps?: Steps): Promise<string> {
  let save: Partial<Save> | null
  try {
    save = JSON.parse(text)
  } catch {
    return text
  }
  if (!save || typeof save.version !== 'number' || save.version >= version) return text
  return JSON.stringify(await upgrade(save as Save, version, steps))
}
