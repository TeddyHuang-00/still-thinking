import type { Attachment } from 'svelte/attachments'
import { fitTo } from './resize'

/** Below this share of the usual size, pictures next to names make room first. */
const CROWDED = 0.85

/** Nobody can read names that are smaller than this, in pixels. */
const LEAST = 8

/** What numbers look like. Digits are as wide as each other, so only new shapes need a look. */
export const shapeOf = (numbers: string[]) => numbers.join(' ').replace(/\d/g, '0')

/** How much of a name there is room for. Browsers cut it off for less than a whole pixel. */
function shareOf(name: Element): number {
  const all = document.createRange()
  all.selectNodeContents(name)
  const { paddingLeft, paddingRight } = getComputedStyle(name)
  const beside = parseFloat(paddingLeft) + parseFloat(paddingRight)
  const room = name.getBoundingClientRect().width - beside
  const need = all.getBoundingClientRect().width
  /* Browsers round, too. */
  return need > room + 0.05 ? room / need : 1
}

/**
 * Writes all the names in a row smaller when one of them would be cut off otherwise, together
 * with the titles that they are in. If that is not enough, the row is marked as crowded.
 * Titles inside of the names leave the lines as high as they are, so that nothing moves.
 */
export const shrinkNames =
  (_names: string[], selector: string, title = selector): Attachment<HTMLElement> =>
  (row) => {
    function measure() {
      const names = [...row.querySelectorAll(selector)]
      const titles = [...row.querySelectorAll<HTMLElement>(title)]
      const least = () => Math.min(...names.map(shareOf))
      for (const { style } of titles) style.fontSize = ''
      row.removeAttribute('data-crowded')
      if (least() < CROWDED) row.setAttribute('data-crowded', '')
      const usual = titles.map((each) => parseFloat(getComputedStyle(each).fontSize))
      /* Letters don't always shrink by the same share as their size: some keep to whole pixels. */
      for (let share = least(), all = 1, tries = 0; share < 1 && tries < 6; tries++) {
        all *= tries ? Math.min(share, 0.97) : share
        titles.forEach(({ style }, at) => {
          style.fontSize = `${Math.max(LEAST, Math.floor(usual[at]! * all * 10) / 10)}px`
        })
        share = least()
      }
    }

    // Fitting text can change the width of the flex row we are measuring.
    const stop = fitTo(row, measure)
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      stop()
      document.fonts.removeEventListener('loadingdone', measure)
    }
  }
