import type { Attachment } from 'svelte/attachments'

/**
 * Marks a row of tabs with `data-tight` while their names don't all fit into it. What then
 * goes is up to its styles, since names are as long as a language makes them.
 */
function fit(nav: HTMLElement) {
  const isCut = (name: Element) =>
    getComputedStyle(name).overflowX !== 'visible' && name.scrollWidth > name.clientWidth

  /** Everything is back in place before anybody can see it. */
  const tabs = [...nav.children] as HTMLElement[]
  const last = tabs.at(-1)
  if (!last) return
  nav.removeAttribute('data-tight')
  const names = [...nav.querySelectorAll('.name')]
  const cut = names.some((name) => isCut(name) || isCut(name.parentElement!))

  // Some rows give every tab a little less than it needs, which cuts names off, too.
  for (const tab of tabs) tab.style.flex = 'none'
  const start = last.offsetParent === nav ? 0 : nav.offsetLeft
  const end = last.offsetLeft - start + last.offsetWidth
  const room = nav.clientWidth - parseFloat(getComputedStyle(nav).paddingRight)
  for (const tab of tabs) tab.style.flex = ''

  nav.toggleAttribute('data-tight', cut || end > room)
}

/** Move only the tab row, never the game underneath. This also runs for keyboard turns. */
function row(compact: boolean): Attachment<HTMLElement> {
  return (nav) => {
    function measure() {
      if (compact) fit(nav)
      const active = nav.querySelector<HTMLElement>('[aria-current]')
      if (!active || nav.scrollWidth <= nav.clientWidth) return
      const frame = nav.getBoundingClientRect()
      const tab = active.getBoundingClientRect()
      const name = active.querySelector<HTMLElement>('.name')
      const label =
        name?.offsetWidth && getComputedStyle(name).opacity !== '0'
          ? name.getBoundingClientRect()
          : tab
      const left = Math.min(tab.left, label.left) - frame.left
      const right = Math.max(tab.right, label.right) - frame.right
      if (left < 0) nav.scrollLeft += left - 8
      else if (right > 0) nav.scrollLeft += right + 8
    }

    // Wrapping the row can resize the very box we watch. Fit it before the first paint
    // and schedule subsequent adjustments outside the observer's delivery cycle.
    measure()
    let frame = 0
    const sizes = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    })
    sizes.observe(nav)
    const changes = new MutationObserver(measure)
    changes.observe(nav, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['aria-current'],
    })
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      changes.disconnect()
      document.fonts.removeEventListener('loadingdone', measure)
    }
  }
}

export const mindNames = row(true)
export const revealTab = row(false)
