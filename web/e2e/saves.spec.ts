import { expect, test, type Page } from '@playwright/test'
import { almostSolved, board, cell, loadSave, open } from './helpers'

/** Reads the stored save, or replaces it if `value` is given. */
const stored = (page: Page, value?: string) =>
  page.evaluate(
    (value) =>
      new Promise<string>((resolve, reject) => {
        const opening = indexedDB.open('back-page', 1)
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('saves', 'readwrite')
          const store = transaction.objectStore('saves')
          if (value !== undefined) store.put(value, 'current')
          const reading = store.get('current')
          transaction.oncomplete = () => {
            opening.result.close()
            resolve(reading.result)
          }
        }
      }),
    value,
  )

test('a copied save can be loaded in another browser', async ({ browser, browserName }) => {
  // Without a window, Chromium needs to be told that copying is fine.
  const permissions = browserName === 'chromium' ? ['clipboard-write'] : []
  const first = await (await browser.newContext({ permissions })).newPage()
  await open(first)
  await cell(first, 20).click()
  await expect(cell(first, 20)).toHaveAccessibleName(/clear/)
  const expected = await board(first)
  await first.getByRole('button', { name: 'Backup' }).click()
  await first.getByRole('button', { name: 'Copy save' }).click()
  await expect(first.getByRole('button', { name: 'Copied' })).toBeVisible()
  // Pasting is the one way to read the clipboard that every browser allows.
  await first.getByLabel('Paste a save here').press('ControlOrMeta+v')
  const save = await first.getByLabel('Paste a save here').inputValue()

  const other = await (await browser.newContext()).newPage()
  await open(other)
  await loadSave(other, save)
  await expect(cell(other, 20)).toHaveAccessibleName(/clear/)
  expect(await board(other)).toEqual(expected)
})

test('a bad save is refused and the game is kept', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  const before = await board(page)
  for (const bad of ['not a save!', btoa('{}'), almostSolved().slice(0, 200)]) {
    await loadSave(page, bad)
    await expect(page.getByRole('alert')).toContainText('Nothing was replaced')
    await page.getByRole('button', { name: 'Close' }).click()
  }
  expect(await board(page)).toEqual(before)
})

test('a damaged save is reported and left alone until the player decides', async ({ page }) => {
  await open(page)
  await stored(page, 'damaged')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your save couldn’t be opened' })).toBeVisible()
  expect(await stored(page)).toBe('damaged')
  await page.getByRole('button', { name: 'Start a new game' }).click()
  await expect(cell(page, 0)).toBeVisible()
})

test('starting over asks first', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await expect(page.getByText('3 boards solved')).toBeVisible()
  await page.getByRole('button', { name: 'Backup' }).click()
  await page.getByRole('button', { name: 'Start over…' }).click()
  await page.getByRole('button', { name: 'Erase everything and start over' }).click()
  await expect(page.getByRole('heading', { name: 'Minesweeper No. 1' })).toBeVisible()
  await expect(page.getByText('boards solved')).toBeHidden()
})

test('only one tab plays at a time, and progress moves with it', async ({ context }) => {
  const first = await context.newPage()
  await open(first)
  await cell(first, 27).click()
  await expect(cell(first, 27)).toHaveAccessibleName(/clear/)
  const expected = await board(first)

  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('button', { name: 'Play here instead' }).click()
  await expect(cell(second, 27)).toBeVisible()
  expect(await board(second)).toEqual(expected)
  await expect(first.getByText('Already open in another tab')).toBeVisible()
})
