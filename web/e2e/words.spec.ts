import { expect, type Page } from '@playwright/test'
import { busyGame, loadSave, open, openMenu, reload, test } from './helpers'

/** The last page, which has another name in plain words. Dialogs may hide it from readers. */
const last = (page: Page) => page.locator('nav button').last()

test('some themes do without the words of the trade, unless they are wanted', async ({ page }) => {
  await open(page, '/?theme=toybox')
  await loadSave(page, busyGame())
  await expect(last(page)).toHaveText('Progress')
  await expect(page.locator('main')).not.toContainText(/agent|copilot/i)

  await openMenu(page, 'Look')
  await page.getByRole('switch', { name: 'Plain words' }).click()
  // The menu stays open while the words behind it change.
  await expect(last(page)).toHaveText('Training')
  await expect(page.getByRole('switch', { name: 'Plain words' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('main')).toContainText(/agent/i)

  await reload(page)
  await expect(last(page)).toHaveText('Training')
})

test('the language picker shows each language by its own name alone', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await expect(page.getByRole('dialog').locator('button[lang]')).toHaveText([
    'English',
    '简体中文',
    '日本語',
    '한국어',
    'Español',
    'Deutsch',
    'Français',
  ])
})

test('plain words come in every language', async ({ page }) => {
  await open(page, '/?theme=garden')
  await loadSave(page, busyGame())
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('button', { name: '简体中文' }).click()
  await expect(last(page)).toHaveText('成长')
  await expect(page.locator('main')).not.toContainText(/智能体|副驾/)
})

test('other themes keep their words', async ({ page }) => {
  await open(page, '/?theme=book')
  await loadSave(page, busyGame())
  await expect(last(page)).toHaveText('Training')
  await openMenu(page, 'Look')
  await expect(page.getByRole('switch', { name: 'Plain words' })).toHaveCount(0)
  await page.getByRole('dialog').getByText('Garden').click()
  await expect(last(page)).toHaveText('Progress')
  await expect(page.getByRole('switch', { name: 'Plain words' })).toBeChecked()
})
