import type { Option } from '../options'
import type { Theme } from '../types'
import happy from './fonts/happy-1.woff2?url'

/** What both cosy themes are written with, but for headings. */
export const BODY = "'Still Thinking Nunito', var(--font-system), sans-serif"

/** What headings of both are written with, but for Latin letters. */
export const letters: Theme['letters'] = {
  zh: { family: "'Still Thinking Happy'", load: () => import('./fonts/happy.css'), files: [happy] },
}

/** Whether to do without the words of the trade. */
export const words: Option = { is: 'switch', usual: () => true }
