/**
 * Small things this browser remembers about the player, apart from the save.
 * Losing them does no harm, so storage that fails is ignored.
 */
export function remembered(key: string) {
  const name = `back-page:${key}`
  const all = (): string[] => {
    try {
      const found: unknown = JSON.parse(localStorage.getItem(name) ?? '[]')
      return Array.isArray(found) ? found : []
    } catch {
      return []
    }
  }
  return {
    has: (item: string) => all().includes(item),
    add(item: string) {
      try {
        localStorage.setItem(name, JSON.stringify([...new Set([...all(), item])]))
      } catch {
        // The browser refuses to store anything.
      }
    },
  }
}

/** The games that the player has read the picture cards of. */
export const met = remembered('met')
