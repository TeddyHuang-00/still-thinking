/** Whether something at a point covers what lies behind the sheets. */
const covered = (target: EventTarget | null) =>
  (target as Element).closest?.('.sheet, header, nav, dialog, button, [popover]')

/**
 * What a click behind all sheets has hit. The page lies above it, so the browser can't tell.
 * Things are as round as they need to be.
 */
export function poked<T extends { box: () => DOMRect | undefined }>(
  { target, clientX, clientY }: MouseEvent,
  things: T[],
): T | undefined {
  if (covered(target)) return
  const hits = things.flatMap((thing) => {
    const { x, y, width, height } = thing.box() ?? new DOMRect()
    const far = Math.hypot(clientX - (x + width / 2), clientY - (y + height / 2))
    return width > 0 && far < Math.max(width, height) / 2 + 6 ? [{ thing, far }] : []
  })
  return hits.sort((a, b) => a.far - b.far)[0]?.thing
}
