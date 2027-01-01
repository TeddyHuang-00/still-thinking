/** Everything that has a place here, in the one tree that all commands and panes go by. */
import { engine } from '../engine/client.svelte'
import { numberOf } from '../engine/number'
import { text } from '../text'
import { howTo } from '../ui/keys'
import { shellWords as say } from '../text/shell'
import type { PageLink } from '../themes/types'
import type { PageId } from '../engine/games'
import { find, plain } from './choose'
import { folderOf, folders, HOME } from './folders'
import { line, refuse, type Piece } from './reply'
import { reports } from './weather'

export const README = 'readme.txt'
export const QUESTION = 'question.txt'
const RULES = 'rules.txt'

interface Place {
  /** In full, such as `/home/you/mines`. */
  path: string
  name: string
  about: string
}

export interface File extends Place {
  is: 'file'
  /** Not for everybody. */
  locked?: boolean
  read: () => Piece[]
}

export interface Folder extends Place {
  is: 'folder'
  /** The page that opens here, and whether there is something new on it. */
  page?: PageId
  hint?: boolean
  holds: () => Node[]
}

export type Node = File | Folder

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)

const folder = (path: string, holds: () => Node[], more: Partial<Folder> = {}): Folder => ({
  is: 'folder',
  path,
  name: nameOf(path),
  about: '',
  holds,
  ...more,
})

const file = (path: string, about: string, read: () => Piece[], locked = false): File => ({
  is: 'file',
  path,
  name: nameOf(path),
  about,
  read,
  locked,
})

/** What belongs to a page: how the game goes, and the board on the desk. */
function ofPage(page: PageId): Node[] {
  if (page === 'progress') return []
  const path = folderOf(page)
  const number = numberOf(engine.view, page)
  const rules = file(`${path}/${RULES}`, say.files.readable, () => [
    line(howTo(page).cards.join('\n')),
  ])
  if (number === undefined) return [rules]
  const board = text.place(page, number)
  return [rules, file(`${path}/${board}`, say.files.open, () => refuse(say.inUse(board)))]
}

/** What the player keeps at home. */
export const atHome = (pages: PageLink[]): Node[] => [
  ...pages.map(({ id, name, hint }) =>
    folder(folderOf(id), () => ofPage(id), { about: name, page: id, hint }),
  ),
  file(`${HOME}/${README}`, say.files.readable, () => [line(say.files.readme)]),
  file(`${HOME}/${QUESTION}`, say.files.locked, () => refuse(say.denied(QUESTION)), true),
]

/** Somebody else lives here, too. */
function nextDoor(): Node[] {
  const path = '/home/guest/weather'
  const found = reports().map(({ name, says }) =>
    file(`${path}/${name}`, say.files.readable, () => [line(says)]),
  )
  return found.length > 0 ? [folder(path, () => found)] : []
}

const everything = (pages: PageLink[]): Folder =>
  folder('/', () => [
    folder('/home', () => [folder('/home/guest', nextDoor), folder(HOME, () => atHome(pages))]),
  ])

/** What lies at the end of a path, if there is anything. */
export function follow(path: string, pages: PageLink[]): Node | undefined {
  let here: Node | undefined = everything(pages)
  for (const part of path.split('/').filter(Boolean)) {
    if (here?.is !== 'folder') return
    here = here.holds().find(({ name }) => plain(name) === plain(part))
  }
  return here
}

/** The page with a name, which may be that of its folder or the one on its tab. */
export function pageNamed(word: string, pages: PageLink[]): PageId | undefined {
  const wanted = plain(word.replace(/\/+$/, ''))
  const folder = pages.find(({ id }) => folders[id] === wanted)
  const names = pages.map(({ id, name }) => [id, name])
  return folder?.id ?? find(wanted, Object.fromEntries(names) as Partial<Record<PageId, string>>)
}
