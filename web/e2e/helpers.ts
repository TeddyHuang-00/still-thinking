import { expect, type Page } from '@playwright/test'

export const cell = (page: Page, index: number) => page.locator(`[data-cell="${index}"]`)

/** What every square says to a screen reader, which covers all visible state. */
export const board = (page: Page) =>
  page
    .locator('[data-cell]')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label')))

export async function open(page: Page, path = '/') {
  await page.goto(path)
  await expect(cell(page, 0)).toBeVisible()
}

/** A small board, one safe dig (square 63) away from being solved. */
export function almostSolved(): string {
  const picture = (cells: number[]) =>
    Array.from({ length: 64 }, (_, index) => (cells.includes(index) ? '1' : '0')).join('')
  const mined = [0, 2, 4, 6, 9, 16, 20, 32, 34, 48]
  const safe = Array.from({ length: 63 }, (_, index) => index).filter((i) => !mined.includes(i))
  const save = {
    version: 1,
    game: {
      rng: { state: 1, stream: 109 },
      mines: {
        size: 'small',
        board: {
          grid: { width: 8, height: 8 },
          mines: 10,
          status: 'playing',
          mined: picture(mined),
          open: picture(safe),
          flagged: picture([]),
        },
        number: 5,
        solved: 3,
      },
    },
  }
  return btoa(JSON.stringify(save))
}

export async function loadSave(page: Page, save: string) {
  await page.getByRole('button', { name: 'Backup' }).click()
  await page.getByLabel('Paste a save here').fill(save)
  await page.getByRole('button', { name: 'Replace my game with this' }).click()
}
