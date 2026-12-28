/**
 * Keeps the height that an element has once needed, for as long as the room around it is
 * as wide as now. What a copilot or an agent does changes the text many times a second,
 * and everything below would jump with every line that comes or goes.
 */
export function settle(element: HTMLElement) {
  let width = 0
  const observer = new ResizeObserver(() => {
    // Not its own, which may depend on the text.
    const now = element.parentElement?.clientWidth ?? 0
    if (now !== width) {
      width = now
      element.style.minHeight = ''
    }
    element.style.minHeight = `${element.offsetHeight}px`
  })
  observer.observe(element)
  return () => observer.disconnect()
}
