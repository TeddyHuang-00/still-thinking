/**
 * Fit something before its first paint. If fitting can itself change the size of the
 * observed box, do subsequent work between frames, outside resize notification delivery.
 */
export function fitTo(box: HTMLElement, measure: () => void) {
  // Let sibling panels claim their columns before the first width is read.
  let active = true
  queueMicrotask(() => {
    if (active) measure()
  })
  let frame = 0
  const sizes = new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  })
  sizes.observe(box)
  return () => {
    active = false
    sizes.disconnect()
    cancelAnimationFrame(frame)
  }
}
