import { local } from '../preferences'

/**
 * Small things this browser remembers about the player, apart from the save.
 * Losing them does no harm, so storage that fails is ignored.
 */
export function remembered(key: string) {
  const name = `still-thinking:${key}`
  const all = () => local.list(name)
  const set = (items: string[]) => local.set(name, JSON.stringify(items))
  return {
    all,
    has: (item: string) => all().includes(item),
    set,
    add: (item: string) => set([...new Set([...all(), item])]),
  }
}

/** The games that the player has read the picture cards of. */
export const met = remembered('met')
