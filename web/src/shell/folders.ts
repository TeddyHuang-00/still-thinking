import type { PageId } from '../engine/games'

/** What each page is called here, in every language. */
export const folders: Record<PageId, string> = {
  mines: 'mines',
  merge: '2048',
  tower: 'hanoi',
  snake: 'snake',
  sudoku: 'sudoku',
  pipes: 'pipes',
  nonogram: 'nonogram',
  arrows: 'arrows',
  password: 'password',
  reversi: 'reversi',
  life: 'life',
  progress: 'training',
}

const HOMES = '/home'
const PLAYER = 'you'
/** Where the player lives, which is written as `~`. */
export const HOME = `${HOMES}/${PLAYER}`

/** Where a page is, in full: `/home/you/mines`. */
export const folderOf = (page: PageId) => `${HOME}/${folders[page]}`

/** The same as everybody writes it: `~/mines`. */
export const short = (path: string) =>
  path === HOME || path.startsWith(`${HOME}/`) ? `~${path.slice(HOME.length)}` : path

/** What somebody means by a path, seen from a folder. Nothing if it leads out of everything. */
export function resolve(written: string, from: string): string | undefined {
  const [first = '', ...rest] = written.split('/')
  // `~` alone is the player's own home, and `~guest` is that of a guest.
  const whose = /^~(\w*)$/.exec(first)?.[1]
  const start = whose === undefined ? (first === '' ? '' : `${from}/${first}`) : homeOf(whose)
  const way: string[] = []
  for (const part of [...start.split('/'), ...rest]) {
    if (part === '' || part === '.') continue
    if (part !== '..') way.push(part)
    else if (way.pop() === undefined) return
  }
  return `/${way.join('/')}`
}

const homeOf = (whose: string) => `${HOMES}/${whose || PLAYER}`
