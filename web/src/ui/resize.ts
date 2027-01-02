/**
 * Fit something before its first paint. If fitting can itself change the size of the
 * observed box, do subsequent work between frames, outside resize notification delivery.
 */
export function fitTo(box: HTMLElement, measure: () => void) {
  measure()
  let frame = 0
  const sizes = new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  })
  sizes.observe(box)
  return () => {
    sizes.disconnect()
    cancelAnimationFrame(frame)
  }
}
