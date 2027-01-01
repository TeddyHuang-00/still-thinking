/** Preferences can be forgotten. Saves have a separate, durable store in the worker. */
function preferences(area: 'localStorage' | 'sessionStorage') {
  const temporary = new Map<string, string | null>()

  function get(key: string): string | null {
    if (temporary.has(key)) return temporary.get(key)!
    try {
      return window[area].getItem(key)
    } catch {
      return null
    }
  }

  function set(key: string, value: string | null): boolean {
    try {
      if (value === null) window[area].removeItem(key)
      else window[area].setItem(key, value)
      temporary.delete(key)
      return true
    } catch {
      temporary.set(key, value)
      return false
    }
  }

  function list(key: string): string[] {
    try {
      const items: unknown = JSON.parse(get(key) ?? '[]')
      if (Array.isArray(items)) return items.filter((item) => typeof item === 'string')
    } catch {
      // Left over from a damaged or older preference.
    }
    return []
  }

  return { get, set, list }
}

export const local = preferences('localStorage')
export const session = preferences('sessionStorage')
