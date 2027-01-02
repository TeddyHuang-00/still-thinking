import type { Option } from '../options'
import type { Theme } from '../types'
import happy from './fonts/happy-1.woff2?url'
import jua from './fonts/jua-1.woff2?url'
import nunitoRu from './fonts/nunito-ru.woff2?url'
import pop from './fonts/pop-1.woff2?url'

/** What both cosy themes are written with, but for headings. */
export const BODY = "'Still Thinking Nunito', var(--font-system), sans-serif"

/** What headings of both are written with, but for Latin letters. */
export const letters: Theme['letters'] = {
  ru: { family: "'Still Thinking Nunito'", files: [nunitoRu] },
  zh: { family: "'Still Thinking Happy'", load: () => import('./fonts/happy.css'), files: [happy] },
  ja: { family: "'Still Thinking Pop'", load: () => import('./fonts/pop.css'), files: [pop] },
  ko: { family: "'Still Thinking Jua'", load: () => import('./fonts/jua.css'), files: [jua] },
}

/** Whether to do without the words of the trade. */
export const words: Option = { is: 'switch', usual: () => true }
