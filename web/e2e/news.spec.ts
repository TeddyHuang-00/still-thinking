import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { loadSave, open, pack, test } from './helpers'

/** A game from before there were any news. */
const old = (name = 'v1') => {
  const path = join(import.meta.dirname, `../../crates/engine/tests/saves/${name}.json`)
  return pack(JSON.parse(readFileSync(path, 'utf8')))
}
const news = (page: Page) => page.getByRole('dialog', { name: 'What’s new' })

test('somebody who comes back is told once what is new', async ({ page }) => {
  await open(page)
  await loadSave(page, old())
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Snake' })).toBeVisible()
  await page.reload()
  await expect(news(page)).toContainText('1 of 4')
  await news(page).getByRole('button', { name: 'Next' }).click()
  await news(page).getByRole('button', { name: 'Try it' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'terminal')
  await news(page).getByRole('button', { name: 'Change back' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'book')
  await news(page).getByRole('button', { name: 'Next' }).click()
  await news(page).getByRole('button', { name: 'Next' }).click()
  await news(page).getByRole('button', { name: 'Let’s play' }).click()
  await expect(news(page)).toBeHidden()
  // The game writes itself down when the page is left.
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(news(page)).toBeHidden()
})

test('a new game is told of and opens where its time has come', async ({ page }) => {
  await open(page)
  await loadSave(page, old('v2-second-volume'))
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Arrows' })).toBeVisible()
  await page.reload()
  await expect(news(page)).toContainText('A new game: Arrows')
  await expect(news(page)).toContainText('1 of 2')
})

test('nobody is told of a game that is still to come', async ({ page }) => {
  await open(page)
  await loadSave(page, old('v2'))
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Snake' })).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Arrows' })).toBeHidden()
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(news(page)).toBeHidden()
})

test('somebody new has nothing to catch up with', async ({ page }) => {
  await open(page)
  await page.locator('[data-cell="0"]').click()
  await page.reload()
  await expect(page.locator('[data-cell="0"]')).toBeVisible()
  await expect(news(page)).toBeHidden()
})

test('the news can be read again', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('button', { name: 'What’s new' }).click()
  await expect(news(page).getByRole('heading', { name: 'A much older terminal' })).toBeVisible()
  // Two versions may well go out on the same day.
  await expect(news(page).getByRole('heading', { level: 3 })).toHaveCount(2)
})
