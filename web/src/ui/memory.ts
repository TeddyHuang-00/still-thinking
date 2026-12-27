/**
 * Small things this browser remembers about the player, apart from the save.
 * Losing them does no harm, so storage that fails is ignored.
 */
export function remembered(key: string) {
  const name = `still-thinking:${key}`
  const all = (): string[] => {
    try {
      const found: unknown = JSON.parse(localStorage.getItem(name) ?? '[]')
      return Array.isArray(found) ? found : []
    } catch {
      return []
    }
  }
  const set = (items: string[]) => {
    try {
      localStorage.setItem(name, JSON.stringify(items))
    } catch {
      // The browser refuses to store anything.
    }
  }
  return {
    all,
    has: (item: string) => all().includes(item),
    set,
    add: (item: string) => set([...new Set([...all(), item])]),
  }
}

/** The games that the player has read the picture cards of. */
export const met = remembered('met')
