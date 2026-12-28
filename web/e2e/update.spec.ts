import { expect, type Page } from '@playwright/test'
import { board, cell, open, openMenu, test } from './helpers'

const HALF_AN_HOUR = 31 * 60_000
const DAY = 24 * 60 * 60_000

const notice = (page: Page) => page.getByRole('complementary', { name: 'New version' })

/** Opens the game with a clock that can be put forward, and a release to come. */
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
  await page.clock.install()
  await open(page, path)
  return { release: () => (released = true), asked: () => asked }
}

test('a page that stays open tells of a newer version', async ({ page }) => {
  const server = await keepOpen(page)
  await cell(page, 20).click()
  await expect(cell(page, 20)).toHaveAccessibleName(/clear/)
  const expected = await board(page)

  await page.clock.fastForward(HALF_AN_HOUR)
  await expect.poll(server.asked, 'looks for one').toBe(2)
  await expect(notice(page)).toBeHidden()

  server.release()
  await page.clock.fastForward(HALF_AN_HOUR)
  await expect(notice(page)).toBeVisible()
  // The game goes on where it was, and there is nothing more to tell.
  await notice(page).getByRole('button', { name: 'Refresh' }).click()
  await expect(notice(page)).toBeHidden()
  await expect(page.locator('script[src^="././"]')).toBeAttached()
  await expect(cell(page, 0)).toBeVisible()
  expect(await board(page)).toEqual(expected)
  const before = server.asked()
  await page.clock.fastForward(HALF_AN_HOUR)
  await expect.poll(server.asked).toBe(before + 1)
  await expect(notice(page)).toBeHidden()
})

test('whoever would rather not refresh is left alone for a day', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await page.clock.fastForward(HALF_AN_HOUR)
  await notice(page).getByRole('button', { name: 'Later' }).click()
  await expect(notice(page)).toBeHidden()
  await page.clock.fastForward(HALF_AN_HOUR)
  await expect(notice(page)).toBeHidden()

  // Until then, the menu has it.
  await openMenu(page, 'Look')
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toContainText('There is a newer version')
  await menu.getByRole('button', { name: 'Close' }).click()

  await page.clock.fastForward(DAY)
  await expect(notice(page)).toBeVisible()
})

test('the notice waits for somebody to see it', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await page.clock.fastForward(HALF_AN_HOUR)
  await expect(notice(page)).toBeVisible()
  await page.clock.runFor(60_000)
  await expect(notice(page)).toBeVisible()
  await page.mouse.move(5, 5)
  await page.clock.runFor(20_000)
  await expect(notice(page)).toBeHidden()
})

test('without a connection, the game goes on', async ({ page }) => {
  const server = await keepOpen(page)
  server.release()
  await page.clock.fastForward(HALF_AN_HOUR)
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
