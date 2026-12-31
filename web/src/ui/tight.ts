import type { Attachment } from 'svelte/attachments'

/**
 * Marks a row of tabs with `data-tight` while their names don't all fit into it. What then
 * goes is up to its styles, since names are as long as a language makes them.
 */
export const mindNames =
  (_names: string[]): Attachment<HTMLElement> =>
  (nav) => {
    const isCut = (name: Element) =>
      getComputedStyle(name).overflowX !== 'visible' && name.scrollWidth > name.clientWidth

    /** Everything is back in place before anybody can see it. */
    function measure() {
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

    const sizes = new ResizeObserver(measure)
    sizes.observe(nav)
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      sizes.disconnect()
      document.fonts.removeEventListener('loadingdone', measure)
    }
  }
