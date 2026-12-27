import type { PageId } from '../ui/Nav.svelte'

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
  progress: 'training',
}
