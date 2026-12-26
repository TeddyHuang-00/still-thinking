import { expect, test, type Page } from '@playwright/test'
import { busyGame, go, loadSave, open, plainSnake, stock, upgrade } from './helpers'

const court = (page: Page) => page.locator('[data-head]')
const head = async (page: Page) => Number(await court(page).getAttribute('data-head'))
const status = (page: Page) => page.getByRole('status').first()
const pace = (page: Page, name: string) => page.locator('label', { hasText: name }).click()

/** A court of 10 by 10 with a new snake on squares 43 to 45, going right. */
async function openSnake(page: Page, owned: Record<string, number> = {}, charge = 0) {
  await open(page)
  const stock = { ore: 1e9, alloy: 1e9, hours: 1e9, charge }
  await loadSave(page, busyGame({ stock, owned: { ...plainSnake, ...owned } }))
  await go(page, 'Snake')
  await page.getByRole('button', { name: 'New run' }).click()
  await expect(status(page)).toHaveText('Pick a direction to set off.')
  await expect(court(page)).toHaveAttribute('data-head', '45')
}

test('a snake sets off with the first turn and crashes into a wall', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowUp')
  await expect(status(page)).toHaveText(/^\d+ bites?$/)
  await expect(status(page)).toHaveText(/^Ouch!/)
  await expect(court(page)).toHaveAttribute('data-head', '5')
  // A key pressed too late must not start the next run.
  await page.keyboard.press('ArrowDown')
  await expect(status(page)).toHaveText(/^Ouch!/)
  await page.keyboard.press('Space')
  await expect(status(page)).toHaveText('Pick a direction to set off.')
})

test('a pause lasts until the next turn', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(status(page)).toHaveText('Paused. Any turn goes on.')
  const paused = await head(page)
  expect(paused).toBeGreaterThan(45)
  await page.waitForTimeout(500)
  expect(await head(page)).toBe(paused)
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => head(page)).toBeGreaterThanOrEqual(paused + 10)
})

test('nothing moves while the player looks elsewhere', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowDown')
  await go(page, 'Hanoi')
  await page.waitForTimeout(1500)
  await go(page, 'Snake')
  await expect(status(page)).toHaveText('Paused. Any turn goes on.')
  await page.getByRole('button', { name: 'New run' }).click()
  await page.keyboard.press('ArrowDown')
  await page.getByRole('button', { name: 'Backup' }).click()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(status(page)).toHaveText('Paused. Any turn goes on.')
})

test('at my pace, every key press is one step', async ({ page }) => {
  await openSnake(page)
  await pace(page, 'My pace')
  await expect(page.getByRole('radio', { name: 'My pace ×0.6' })).toBeChecked()
  // The arrow keys must steer again, and not go through the speeds.
  for (const [key, cell] of [
    ['ArrowRight', 46],
    ['ArrowDown', 56],
    ['d', 57],
    ['ArrowDown', 67],
  ] as const) {
    await page.keyboard.press(key)
    await expect(court(page)).toHaveAttribute('data-head', String(cell))
  }
  await page.waitForTimeout(400)
  expect(await head(page)).toBe(67)
  await expect(page.getByText(/^Snake court, 10 by 10\. Head at row 7, column 8, /)).toBeAttached()
})

test('a bite pays, and shows how much', async ({ page }) => {
  await openSnake(page)
  await pace(page, 'My pace')
  const before = await stock(page, 'charge').textContent()
  const text = (await page.getByText(/^Snake court/).textContent())!
  const [row, column] = /Food at row (\d+), column (\d+)/.exec(text)!.slice(1).map(Number)
  // The snake lies in the fifth row, with its head in the sixth column.
  const [down, right] = [row! - 5, column! - 6]
  const press = async (key: string, times: number) => {
    for (let time = 0; time < times; time++) await page.keyboard.press(key)
  }
  // Leaves the row first, so that the body is never in the way.
  await press(down > 0 ? 'ArrowDown' : 'ArrowUp', Math.max(Math.abs(down), 1))
  await press(right > 0 ? 'ArrowRight' : 'ArrowLeft', Math.abs(right))
  if (down === 0) await press('ArrowDown', 1)
  await expect(status(page)).toHaveText('1 bite')
  await expect(page.locator('.gain')).toHaveText(/^\+/)
  await expect(stock(page, 'charge')).not.toHaveText(before!)
})

test('cold feet stop just before a crash', async ({ page }) => {
  await openSnake(page, { snakeBrake: 1 })
  await expect(page.getByText('1 stop')).toBeVisible()
  await page.keyboard.press('ArrowUp')
  await expect(status(page)).toHaveText('Phew! Pick a way out.')
  await page.keyboard.press('ArrowLeft')
  await expect(status(page)).toHaveText(/^Ouch!/)
})

test('larger courts are used at once when no run has begun', async ({ page }) => {
  await openSnake(page, { snakeBrake: 1, snakeFood: 1 }, 5000)
  await upgrade(page, 'snakeCourt').click()
  await expect(page.getByText(/^Snake court, 12 by 12/)).toBeAttached()
})
