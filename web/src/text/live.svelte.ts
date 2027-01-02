/**
 * Words that may change while they are on the page, and what changes them. Read them only
 * while drawing or in something derived, never once and for all.
 */
export function live<Part extends object>(first?: Part) {
  let words = $state.raw(first)
  const part = new Proxy({} as Part, {
    get: (_, key) => words![key as keyof Part],
  })
  return [part, (next: Part) => void (words = next), () => words !== undefined] as const
}
