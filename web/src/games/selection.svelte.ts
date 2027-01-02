/**
 * Keep ordinary tools selected between boards. A tool that spends a use
 * is armed for one board only, even when an automatic player replaces it.
 */
export function selection<T extends string>(
  initial: T,
  limited: T,
  board: () => number,
  uses: () => number,
) {
  let chosen = $state.raw<{ tool: T; board: number }>()
  const disabled = $derived(uses() > 0 ? undefined : limited)
  const value = $derived.by(() => {
    if (!chosen) return initial
    if (chosen.tool === limited && (disabled !== undefined || chosen.board !== board()))
      return initial
    return chosen.tool
  })

  // An armed tool can't silently come back after a period of No help.
  $effect.pre(() => {
    if (chosen?.tool === limited && disabled !== undefined) chosen = undefined
  })

  function choose(tool: T) {
    if (tool !== disabled) chosen = { tool, board: board() }
  }

  return {
    get value() {
      return value
    },
    get disabled() {
      return disabled
    },
    choose,
    toggle: (tool: T) => choose(value === tool ? initial : tool),
    reset: () => {
      chosen = undefined
    },
  }
}
