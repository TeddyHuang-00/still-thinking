import { expect, type Page } from '@playwright/test'
import { calm, faults, go, loadSave, locked, open, pass, stock, test } from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const shelf = (page: Page) => page.getByRole('group', { name: 'Games', exact: true })
const slot = (page: Page, at: number) => page.locator(`[data-at="${at}"]`)
const guesses = (page: Page) =>
  page.getByRole('list', { name: 'Earlier guesses' }).getByRole('listitem')

async function openLock(page: Page, desk: Record<string, unknown> = {}, path?: string) {
  await open(page, path)
  await loadSave(page, locked({ slots: [null, null, null], ...desk }))
  await go(page, 'Password')
  await expect(slot(page, 0)).toBeVisible()
}

/** What is in the slots, in order. */
const filled = (page: Page) =>
  page
    .locator('[data-at]')
    .evaluateAll((slots) => slots.map((one) => one.getAttribute('aria-label')!.split(': ')[1]))

test('agents have to win a board for every slot', async ({ page }) => {
  await openLock(page)
  await expect(status(page)).toHaveText('24 codes can still be right')
  const attempt = page.getByRole('button', { name: 'Try it' })
  await expect(attempt).toBeDisabled()
  await shelf(page).getByRole('button', { name: 'Minesweeper' }).click()
  await shelf(page).getByRole('button', { name: 'Hanoi' }).click()
  await expect(attempt).toBeDisabled()
  await shelf(page).getByRole('button', { name: 'Arrows' }).click()
  expect(await filled(page)).toEqual(['Minesweeper', 'Hanoi', 'Arrows'])
  await attempt.click()
  await expect(status(page)).toHaveText('0 of 3 boards won')
  // What has been tried can't be changed any more.
  await expect(shelf(page).getByRole('button', { name: 'Snake' })).toBeDisabled()
  await expect(slot(page, 0)).toHaveAccessibleName('Minesweeper, still playing. Go and help')
  await expect(async () => {
    await pass(page, 10)
    await expect(guesses(page)).toHaveCount(1, { timeout: 100 })
  }).toPass()
  await expect(guesses(page)).toHaveAccessibleName(
    'Minesweeper, Hanoi, Arrows: 1 in the right slot, 2 in the wrong one',
  )
  // The same again would be a waste.
  await expect(status(page)).toHaveText('You have tried that one already.')
  await expect(attempt).toBeDisabled()
})

test('the right code opens the lock', async ({ page }) => {
  await openLock(page)
  const sand = await stock(page, 'ore').textContent()
  await page.keyboard.press('1')
  await page.keyboard.press('4')
  await page.keyboard.press('2')
  expect(await filled(page)).toEqual(['Minesweeper', 'Arrows', 'Hanoi'])
  await page.keyboard.press('Enter')
  await expect(status(page)).toHaveText('0 of 3 boards won')
  await expect(async () => {
    await pass(page, 10)
    await expect(status(page)).toHaveText('Open after 1 guess. Pure skill!', { timeout: 100 })
  }).toPass()
  await expect(page.getByRole('heading', { name: 'Behind the lock' })).toBeVisible()
  await expect(page.getByText('weather/0001.txt')).toBeVisible()
  expect(sand).toBeTruthy()
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Archive #2' })).toBeVisible()
  expect(new Set(await filled(page))).toEqual(new Set(['empty']))
  await expect(guesses(page)).toHaveCount(0)
})

test('keys and the mouse change what is in the slots', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'phones have neither')
  await openLock(page)
  // As fast as somebody who knows what they want.
  await page.keyboard.type('123')
  expect(await filled(page)).toEqual(['Minesweeper', 'Hanoi', 'Snake'])
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('1')
  expect(await filled(page)).toEqual(['Snake', 'Hanoi', 'Minesweeper'])
  await slot(page, 1).click()
  await page.keyboard.press('Backspace')
  expect(await filled(page)).toEqual(['Snake', 'empty', 'Minesweeper'])
  await slot(page, 0).dragTo(slot(page, 1))
  await expect.poll(() => filled(page)).toEqual(['empty', 'Snake', 'Minesweeper'])
  await shelf(page).getByRole('button', { name: 'Arrows' }).dragTo(slot(page, 0))
  await expect.poll(() => filled(page)).toEqual(['Arrows', 'Snake', 'Minesweeper'])
  await slot(page, 2).dragTo(page.getByRole('heading', { level: 2 }).first())
  await expect.poll(() => filled(page)).toEqual(['Arrows', 'Snake', 'empty'])
})

test('a slot leads to its game, and the game back to the lock', async ({ page }) => {
  await openLock(page, { slots: ['mines', 'tower', 'arrows'], won: [false, false, false] })
  await slot(page, 1).click()
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('Hanoi')
  await page.getByRole('button', { name: 'The password is waiting for this board' }).click()
  await expect(status(page)).toHaveText(/of 3 boards won/)
  await go(page, 'Snake')
  await page.getByRole('button', { name: 'The password needs nothing from here' }).click()
  await expect(slot(page, 0)).toBeVisible()
})

test('a codebreaker cracks locks by itself', async ({ page }) => {
  await openLock(page)
  await page.getByRole('switch', { name: 'Codebreaker' }).click()
  await expect(async () => {
    await pass(page, 60)
    await expect(page.getByText('weather/0001.txt')).toBeVisible({ timeout: 100 })
  }).toPass()
})

test('a password can be typed', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'nobody types that on a phone')
  await openLock(page, {}, '/?theme=terminal')
  const type = async (line: string) => {
    const prompt = page.getByRole('textbox', { name: 'Command line' })
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
  }
  await type('try hanoi arrows')
  await expect(page.getByText('It takes 3 different games.')).toBeVisible()
  await type('put 3 snake')
  expect(await filled(page)).toEqual(['empty', 'empty', 'Snake'])
  await type('try hanoi arrows minesweeper')
  await expect(status(page)).toHaveText('0 of 3 boards won')
  expect(await page.locator('[data-at]').count()).toBe(3)
})

test('everybody can use a lock', async ({ page }) => {
  await openLock(page, {
    guesses: [{ games: ['snake', 'mines', 'tower'], right: 1, near: 1 }],
  })
  expect(await faults(page)).toEqual([])
})
