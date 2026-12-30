import type { Theme } from '../types'
import mincho from './fonts/mincho-1.woff2?url'
import myeongjo from './fonts/myeongjo-1.woff2?url'
import song from './fonts/song-1.woff2?url'

/** Letters with serifs, for the languages that have their own. */
export const serifs: Theme['letters'] = {
  zh: { family: "'Still Thinking Song'", load: () => import('./fonts/song.css'), files: [song] },
  ja: {
    family: "'Still Thinking Mincho'",
    load: () => import('./fonts/mincho.css'),
    files: [mincho],
  },
  ko: {
    family: "'Still Thinking Myeongjo'",
    load: () => import('./fonts/myeongjo.css'),
    files: [myeongjo],
  },
}
