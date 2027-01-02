import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  go,
  loadSave,
  open,
  openMenu,
  pass,
  plainSnake,
  stock,
  test,
  upgrade,
} from './helpers'

const court = (page: Page) => page.locator('[data-head]')
const head = async (page: Page) => Number(await court(page).getAttribute('data-head'))
const status = (page: Page) => page.getByRole('status').first()
const pace = (page: Page, name: string) => page.locator('label', { hasText: name }).click()

/** A court of 10 by 10 with a new snake on squares 43 to 45, going right. */
async function openSnake(page: Page, owned: Record<string, number> = {}, charge = 0, path = '/') {
  await open(page, path)
  const stock = { ore: 1e9, alloy: 1e9, hours: 1e9, charge }
  await loadSave(page, busyGame({ stock, owned: { ...plainSnake, ...owned } }))
  await go(page, 'Snake')
  await page.getByRole('button', { name: 'New run' }).click()
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(status(page)).toHaveText('Pick a direction to set off.')
  await expect(court(page)).toHaveAttribute('data-head', '45')
}

test('the guide gives the win interval and explains step-by-step play', async ({ page }) => {
  await openSnake(page)
  await page.getByRole('button', { name: 'How to play' }).click()
  const rules = page.getByRole('dialog')
  await expect(rules).toContainText('My pace')
  await expect(rules).toContainText('Every 25 bites')
})

test('requesting a restart pauses the run being kept', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowRight')
  await expect(court(page)).toHaveAttribute('data-head', '46')
  await page.keyboard.press('n')
  const keep = page.getByRole('button', { name: 'Keep playing' })
  await expect(keep).toBeFocused()
  await pass(page, 5)
  await keep.click()
  expect(await head(page)).toBe(46)
  await page.keyboard.press('ArrowDown')
  await expect(court(page)).toHaveAttribute('data-head', '56')
})

/** A second input before the first turn has had a round trip to the worker. */
function turnAnd(page: Page, then: 'blur' | 'restart') {
  return page.evaluate((then) => {
    const press = (key: string) =>
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    press('ArrowDown')
    if (then === 'blur') window.dispatchEvent(new Event('blur'))
    else press('n')
  }, then)
}

test('leaving mid-turn pauses even before the first step is drawn', async ({ page }) => {
  await openSnake(page)
  await turnAnd(page, 'blur')
  await pass(page, 5)
  await expect(status(page)).toHaveText('Paused. Steer into a free square to resume.')
  expect(await head(page)).toBe(55)
})

test('a restart while the first turn is in flight still asks before discarding it', async ({
  page,
}) => {
  await openSnake(page)
  await turnAnd(page, 'restart')
  await pass(page, 5)
  await page.getByRole('button', { name: 'Keep playing' }).click()
  expect(await head(page)).toBe(55)
  await expect(status(page)).toHaveText('Paused. Steer into a free square to resume.')
})

test('a snake sets off with the first turn and crashes into a wall', async ({ page }) => {
  await openSnake(page)
  await pass(page, 5)
  expect(await head(page), 'it waits').toBe(45)
  await page.keyboard.press('ArrowUp')
  await pass(page, 0.5)
  await expect(status(page)).toHaveText(/^\d+ bites?$/)
  await pass(page, 5)
  await expect(status(page)).toHaveText(/^Ouch!/)
  await expect(court(page)).toHaveAttribute('data-head', '5')
  // A key pressed too late must not start the next run.
  await page.keyboard.press('ArrowDown')
  await calm(page)
  await expect(status(page)).toHaveText(/^Ouch!/)
  await page.keyboard.press('Space')
  await expect(status(page)).toHaveText('Pick a direction to set off.')
})

test('a pause lasts until the next turn', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowRight')
  await pass(page, 0.5)
  await page.keyboard.press('Space')
  await expect(status(page)).toHaveText('Paused. Steer into a free square to resume.')
  const paused = await head(page)
  expect(paused).toBeGreaterThan(45)
  await pass(page, 5)
  expect(await head(page)).toBe(paused)
  await page.keyboard.press('ArrowDown')
  await pass(page, 0.5)
  expect(await head(page)).toBeGreaterThanOrEqual(paused + 10)
})

test('one continuous stroke joins the head and tail through a turn', async ({ page }) => {
  await openSnake(page, {}, 0, '/?theme=stream')
  const outline = court(page).locator('path.rim')
  await expect(outline).toHaveCount(1)
  await page.keyboard.press('ArrowDown')
  await calm(page)
  await pass(page, 0.24)
  await expect(outline).toHaveCount(1)
  await expect(outline).toHaveAttribute('d', 'M55 55L55 45L45 45')
})

test('every step of the snake is seen when it is due', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowDown')
  await calm(page)
  expect(await head(page), 'it obeys at once').toBe(55)
  // Four in a second, which no other clock of the game goes along with.
  for (const square of [65, 75, 85]) {
    await pass(page, 0.24)
    expect(await head(page)).toBe(square - 10)
    await pass(page, 0.01)
    expect(await head(page)).toBe(square)
  }
})

test('nothing moves while the player looks elsewhere', async ({ page }) => {
  await openSnake(page)
  await page.keyboard.press('ArrowDown')
  await pass(page, 0.3)
  const left = await head(page)
  expect(left).toBeGreaterThan(45)
  await go(page, 'Hanoi')
  await pass(page, 5)
  await go(page, 'Snake')
  await expect(status(page)).toHaveText('Paused. Steer into a free square to resume.')
  expect(await head(page)).toBe(left)
  await page.getByRole('button', { name: 'New run' }).click()
  await page.getByRole('button', { name: 'Discard it' }).click()
  await page.keyboard.press('ArrowDown')
  await calm(page)
  await openMenu(page, 'Look')
  await pass(page, 5)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(status(page)).toHaveText('Paused. Steer into a free square to resume.')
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
  await pass(page, 5)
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

test('a breakpoint stops just before a crash', async ({ page }) => {
  await openSnake(page, { snakeBrake: 1, snakeSpeed: 1 })
  await pace(page, 'Fast')
  await expect(page.getByText('1 breakpoint')).toBeVisible()
  await page.keyboard.press('ArrowUp')
  await pass(page, 5)
  await expect(status(page)).toHaveText('Phew! Pick a way out.')
  await expect(page.getByText('0 breakpoints')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await pass(page, 5)
  await expect(status(page)).toHaveText(/^Ouch!/)
  await expect(page.getByText('0 breakpoints')).toBeVisible()
  await page.getByRole('button', { name: 'New run' }).click()
  await expect(page.getByText('1 breakpoint')).toBeVisible()
})

test('larger courts are used at once when no run has begun', async ({ page }) => {
  await openSnake(page, { snakeBrake: 1, snakeFood: 1 }, 5000)
  await upgrade(page, 'snakeCourt').click()
  await expect(page.getByText(/^Snake court, 12 by 12/)).toBeAttached()
})
