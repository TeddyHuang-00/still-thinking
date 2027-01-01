import { expect, type Page } from '@playwright/test'
import { almostSolved, board, calm, cell, open, openMenu, pass, test } from './helpers'

const take = (page: Page) => page.getByRole('button', { name: 'Play here instead' })

/** The first tab is already playing. Wait for the second to give up on the lock. */
async function waiting(owner: Page) {
  const other = await owner.context().newPage()
  await other.goto('/')
  await expect(other.locator('#wait')).toHaveCount(0)
  await pass(other, 2)
  await expect(take(other)).toBeVisible()
  return other
}

/** A locked tab may still offer preferences, but it has no game to copy or replace. */
async function noSaveActions(page: Page) {
  const actions = page.getByRole('button', {
    name: /^(Copy save|Start over…|Erase everything and start over|Review save|Open a copy…|Replace my game with this|Keep a copy in a file|Use a file I have|Download a copy)$/,
    disabled: false,
  })
  await expect(actions).toHaveCount(0)
  await expect(page.locator('dialog :is(textarea, input[type=file]):enabled')).toHaveCount(0)
}

test('page shortcuts do nothing while another tab owns the game', async ({ page }) => {
  await open(page)
  const other = await waiting(page)
  await other.keyboard.press(']')
  await other.keyboard.press('[')
  await expect(take(other)).toBeVisible()
  await expect(cell(other, 0)).toBeHidden()
})

test('a second tab cannot start over, import or export through the menu', async ({ page }) => {
  await open(page)
  const other = await waiting(page)
  const menu = other.getByRole('button', { name: 'Menu', exact: true, disabled: false })
  if (await menu.isVisible()) {
    await menu.click()
    const tabs = other.getByRole('group', { name: 'Menu' })
    await expect(tabs).toBeVisible()
    const save = tabs.getByRole('button', { name: 'Save', disabled: false })
    if (await save.isVisible()) await save.click()
    await noSaveActions(other)
  }
  await expect(cell(other, 0)).toBeHidden()
})

test('takeover revokes an open save dialog and preserves the new owner’s moves', async ({
  page,
}) => {
  await open(page)
  await openMenu(page, 'Save')
  await page.getByRole('button', { name: 'Start over…' }).click()
  await expect(page.getByRole('button', { name: 'Erase everything and start over' })).toBeVisible()
  const other = await waiting(page)
  await take(other).click()
  await expect(cell(other, 0)).toBeVisible()
  await noSaveActions(page)
  await page.keyboard.press('Escape')
  await expect(take(page)).toBeVisible()
  await cell(other, 27).click()
  await expect(cell(other, 27)).toHaveAccessibleName(/clear/)
  await calm(other)
  const expected = await board(other)
  await take(page).click()
  await expect(cell(page, 27)).toBeVisible()
  expect(await board(page)).toEqual(expected)
})

test('an import reaching the worker after takeover cannot restart the old game', async ({
  page,
}) => {
  await open(page)
  const other = await waiting(page)
  await take(other).click()
  await expect(cell(other, 0)).toBeVisible()
  await expect(take(page)).toBeVisible()
  // Deliver a late request directly, even though the menu no longer offers it.
  await page.evaluate((save) => window.hand(save).catch(() => {}), almostSolved())
  await calm(page)
  await expect(take(page)).toBeVisible()
  await expect(cell(page, 0)).toBeHidden()
})
