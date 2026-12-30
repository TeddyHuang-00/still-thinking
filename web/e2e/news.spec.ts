import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { loadSave, open, openMenu, pack, test } from './helpers'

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
  await expect(news(page)).toContainText('1 of 14')
  const next = news(page).getByRole('button', { name: 'Next' })
  for (let at = 1; at < 6; at++) await next.click()
  await news(page).getByRole('button', { name: 'Try it' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'toybox')
  // Even where the words change with the theme, the news stay where they are.
  await expect(news(page)).toContainText('6 of 14')
  await expect(page.locator('main')).toContainText('robots')
  await news(page).getByRole('button', { name: 'Change back' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'book')
  for (let at = 6; at < 14; at++) await next.click()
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
  await expect(news(page)).toContainText('1 of 12')
  const next = news(page).getByRole('button', { name: 'Next' })
  for (let at = 1; at < 11; at++) await next.click()
  await expect(news(page)).toContainText('A new game: Arrows')
})

test('nobody is told of a game that is still to come', async ({ page }) => {
  await open(page)
  await loadSave(page, old('v2'))
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Snake' })).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Arrows' })).toBeHidden()
  await page.reload()
  await expect(news(page)).toContainText('1 of 10')
  const next = news(page).getByRole('button', { name: 'Next' })
  for (let at = 1; at < 10; at++) {
    await expect(news(page)).not.toContainText('Arrows')
    await next.click()
  }
  await expect(news(page).getByRole('button', { name: 'Let’s play' })).toBeVisible()
})

test('somebody new has nothing to catch up with', async ({ page }) => {
  await open(page)
  await page.locator('[data-cell="0"]').click()
  await page.reload()
  await expect(page.locator('[data-cell="0"]')).toBeVisible()
  await expect(news(page)).toBeHidden()
})

test('the menu tells which version this is', async ({ page }) => {
  await open(page)
  await openMenu(page, 'About')
  const versions = readdirSync(join(import.meta.dirname, '../src/releases')).filter((name) =>
    /^\d+$/.test(name),
  )
  // None of them may be left out.
  expect(versions.map(Number).sort((a, b) => a - b)).toEqual(versions.map((_, at) => at + 1))
  const about = page.getByRole('dialog')
  await expect(about.getByText(`Version ${versions.length}`, { exact: true })).toBeVisible()
  const commit = await page.locator('meta[name="commit"]').getAttribute('content')
  await expect(about.getByRole('link', { name: commit!.slice(0, 7) })).toHaveAttribute(
    'href',
    `https://github.com/TeddyHuang-00/still-thinking/commit/${commit}`,
  )
})

test('the news can be read again', async ({ page }) => {
  await open(page)
  await openMenu(page, 'About')
  await page.getByRole('button', { name: 'What’s new' }).click()
  await expect(news(page).getByRole('heading', { name: 'A much older terminal' })).toBeVisible()
  // Two versions may well go out on the same day.
  await expect(news(page).getByRole('heading', { level: 3 })).toHaveCount(5)
})
