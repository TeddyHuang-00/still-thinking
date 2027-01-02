/**
 * Keeps the height that an element has once needed, for as long as the room around it is
 * as wide as now. What a copilot or an agent does changes the text many times a second,
 * and everything below would jump with every line that comes or goes.
 */
export function settle(element: HTMLElement) {
  let width = 0
  const observer = new ResizeObserver(([entry]) => {
    const height = entry!.borderBoxSize[0]!.blockSize
    // A hidden row can arrive before its layout. Don't force it into this resize cycle.
    if (!height) return
    // Not its own, which may depend on the text.
    const now = element.parentElement?.clientWidth ?? 0
    // Preserve fractional line heights. Rounding up would resize the row again.
    if (now !== width && element.style.minHeight) {
      element.style.minHeight = ''
      element.style.minHeight = getComputedStyle(element).height
    } else {
      element.style.minHeight = `${height}px`
    }
    width = now
  })
  observer.observe(element)
  return () => observer.disconnect()
}
