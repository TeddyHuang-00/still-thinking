import { readFileSync } from 'node:fs'
import { join } from 'node:path'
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

/** Parts of a save that tests change. */
interface Changes {
  clock?: number
  stock?: { ore: number; alloy: number; hours: number }
  editions?: { number: number; acclaim: number; lifetime: number; can_forget: boolean }
}

/** A game with every page open and two bots in each game. */
export function busyGame(changes: Changes = {}): string {
  const path = join(import.meta.dirname, '../../crates/engine/tests/saves/v2.json')
  const save = JSON.parse(readFileSync(path, 'utf8'))
  const editions = { number: 2, acclaim: 7, lifetime: 9e9, can_forget: true }
  Object.assign(save.game, { clock: Date.now(), editions }, changes)
  return btoa(JSON.stringify(save))
}

export const upgrade = (page: Page, id: string) => page.locator(`[data-upgrade="${id}"]`)

export const go = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name }).click()

/** What the page says is in stock, such as "1.33M". */
export const stock = (page: Page, name: 'ore' | 'alloy' | 'hours') =>
  page.locator(`[data-stock="${name}"]`)
