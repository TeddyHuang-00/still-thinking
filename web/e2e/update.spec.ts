import { expect, type Page } from '@playwright/test'
import { board, calm, cell, open, openMenu, pass, sleep, test } from './helpers'

const HALF_AN_HOUR = 31 * 60
const DAY = 24 * 60 * 60

const notice = (page: Page) => page.getByRole('complementary', { name: 'New version' })

/** Opens the game with a release to come. */
async function keepOpen(page: Page, path?: string) {
  let released = false
  let asked = 0
  await page.route(
    ({ pathname }) => pathname === '/',
    async (route) => {
      asked++
      const response = await route.fetch()
      const page = await response.text()
      // Another name for the same file
      const next = page.replace(/(<script type="module"[^>]* src=")\.\//, '$1././')
      expect(next, 'a page with another script').not.toBe(page)
      await route.fulfill({ response, body: released ? next : page })
    },
  )
  await open(page, path)
  return { release: () => (released = true), asked: () => asked }
}

/** Simulate filling the disk while the game is running, then allow writes again. */
async function fillDisk(page: Page) {
  const put = await page.workers()[0]!.evaluateHandle(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Disk full', 'QuotaExceededError')
    }
    return original
  })
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await expect(page.getByRole('alert')).toContainText('can’t save')
  return () =>
    put.evaluate((original) => {
      IDBObjectStore.prototype.put = original
    })
}

test('a game only in memory never promises to refresh safely', async ({ page }) => {
  const server = await keepOpen(page, '/?theme=terminal')
  await fillDisk(page)
  server.release()
  await sleep(page, HALF_AN_HOUR)
  await calm(page)
  await expect(notice(page)).toBeHidden()
  await openMenu(page, 'Save')
  await expect(page.getByRole('dialog')).not.toContainText('Your progress comes along')
  await page.getByRole('button', { name: 'Close' }).click()
  const line = page.getByRole('textbox', { name: 'Command line' })
  await line.fill('update')
  await line.press('Enter')
  await expect(page.getByRole('log')).toContainText('Download a copy')
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
})

test('a refresh already underway waits for saving to work again', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await sleep(page, HALF_AN_HOUR)
  const held = Promise.withResolvers<void>()
  const asked = Promise.withResolvers<void>()
  await expect(notice(page)).toBeVisible()
  await page.route(
    ({ pathname }) => pathname === '/',
    async (route) => {
      asked.resolve()
      await held.promise
      await route.fallback()
    },
    { times: 1 },
  )
  const refresh = notice(page).getByRole('button', { name: 'Refresh' })
  await refresh.click()
  await asked.promise
  const resume = await fillDisk(page).finally(held.resolve)
  await calm(page)
  await expect(notice(page)).toBeHidden()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await resume()
  await pass(page, 12)
  await expect(refresh).toBeVisible()
  await refresh.click()
  await expect(page.locator('script[src^="././"]')).toBeAttached()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
})

test('a page that stays open tells of a newer version', async ({ page }) => {
  const server = await keepOpen(page)
  await cell(page, 20).click()
  await expect(cell(page, 20)).toHaveAccessibleName(/clear/)
  const expected = await board(page)

  await pass(page, HALF_AN_HOUR)
  await calm(page)
  expect(server.asked(), 'looks for one').toBe(2)
  await expect(notice(page)).toBeHidden()

  server.release()
  await pass(page, HALF_AN_HOUR)
  await calm(page)
  await expect(notice(page)).toBeVisible()
  // The game goes on where it was, and there is nothing more to tell.
  await notice(page).getByRole('button', { name: 'Refresh' }).click()
  await expect(notice(page)).toBeHidden()
  await expect(page.locator('script[src^="././"]')).toBeAttached()
  await expect(cell(page, 0)).toBeVisible()
  expect(await board(page)).toEqual(expected)
  const before = server.asked()
  await pass(page, HALF_AN_HOUR)
  await calm(page)
  expect(server.asked()).toBe(before + 1)
  await expect(notice(page)).toBeHidden()
})

test('whoever would rather not refresh is left alone for a day', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await pass(page, HALF_AN_HOUR)
  await calm(page)
  await notice(page).getByRole('button', { name: 'Later' }).click()
  await expect(notice(page)).toBeHidden()
  await pass(page, HALF_AN_HOUR)
  await calm(page)
  await expect(notice(page)).toBeHidden()

  // Until then, the menu has it.
  await openMenu(page, 'Look')
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toContainText('There is a newer version')
  await menu.getByRole('button', { name: 'Close' }).click()

  await sleep(page, DAY)
  await calm(page)
  await expect(notice(page)).toBeVisible()
})

test('the notice waits for somebody to see it', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await pass(page, HALF_AN_HOUR)
  await calm(page)
  await expect(notice(page)).toBeVisible()
  await pass(page, 60)
  await expect(notice(page)).toBeVisible()
  await page.mouse.move(5, 5)
  await pass(page, 20)
  await expect(notice(page)).toBeHidden()
})

test('without a connection, the game goes on', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await pass(page, HALF_AN_HOUR)
  await calm(page)
  await expect(notice(page)).toBeVisible()
  await page.unrouteAll()
  await page.context().setOffline(true)
  await notice(page).getByRole('button', { name: 'Refresh' }).click()
  await expect(notice(page)).toBeHidden()
  await cell(page, 20).click()
  await expect(cell(page, 20)).toHaveAccessibleName(/clear/)
})

test('the command line gets the newest version', async ({ page }) => {
  const server = await keepOpen(page, '/?theme=terminal')
  server.release()
  await page.getByRole('textbox', { name: 'Command line' }).fill('update')
  await page.getByRole('textbox', { name: 'Command line' }).press('Enter')
  await expect(page.locator('script[src^="././"]')).toBeAttached()
  await expect(cell(page, 0)).toBeVisible()
})
