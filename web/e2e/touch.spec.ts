import { expect, type Page } from '@playwright/test'
import { busyGame, cell, go, loadSave, open, plainSnake, test } from './helpers'

async function hold(page: Page, index: number, moveBy = 0) {
  const box = (await cell(page, index).boundingBox())!
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const session = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] })
  await send('touchStart', [point])
  if (moveBy) await send('touchMove', [{ x: point.x, y: point.y + moveBy }])
  await page.waitForTimeout(600)
  await send('touchEnd', [])
}

test('tapping digs and holding flags', async ({ page }) => {
  await open(page)
  await hold(page, 0)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
  await cell(page, 0).tap()
  // A dig would show by then.
  await page.waitForTimeout(200)
  await expect(cell(page, 0), 'a flag protects against taps').toHaveAccessibleName(/flagged/)
  await cell(page, 36).tap()
  await expect(cell(page, 36)).toHaveAccessibleName(/clear/)
})

test('a keyboard still works right after holding', async ({ page }) => {
  await open(page)
  await hold(page, 0)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
  await cell(page, 36).press('Enter')
  await expect(cell(page, 36)).toHaveAccessibleName(/clear/)
})

test('the flag tool swaps what tapping and holding do', async ({ page }) => {
  await open(page)
  await page.getByText('Flag', { exact: true }).tap()
  await cell(page, 5).tap()
  await expect(cell(page, 5)).toHaveAccessibleName(/flagged/)
  await hold(page, 36)
  await expect(cell(page, 36)).toHaveAccessibleName(/clear/)
})

test('dragging to scroll does not flag', async ({ page }) => {
  await open(page)
  await hold(page, 28, -60)
  await expect(cell(page, 28)).toHaveAccessibleName(/covered/)
})

test('dragging does not flag when there is nothing to scroll', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 1600 })
  await open(page)
  await hold(page, 28, -60)
  await expect(cell(page, 28)).toHaveAccessibleName(/covered/)
})

/** Drags a finger from the middle of something. */
async function swipe(page: Page, selector: string, ways: (readonly [number, number])[]) {
  const box = (await page.locator(selector).boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  const session = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] })
  for (const [dx, dy] of ways) {
    await send('touchStart', [{ x, y }])
    for (const part of [0.3, 0.6, 1]) {
      await send('touchMove', [{ x: x + dx * part, y: y + dy * part }])
    }
    await send('touchEnd', [])
  }
}

test('a snake can be steered by swiping, stopped with a tap and turned with buttons', async ({
  page,
}) => {
  await open(page)
  await loadSave(page, busyGame({ owned: plainSnake }))
  await go(page, 'Snake')
  await page.getByRole('button', { name: 'New run' }).tap()
  // The button may be further down than the court.
  await page.evaluate(() => scrollTo(0, 0))
  const head = async () => Number(await page.locator('[data-head]').getAttribute('data-head'))
  await expect.poll(head).toBe(45)
  await swipe(page, '.court', [[0, 40]])
  await expect.poll(head).toBeGreaterThanOrEqual(55)
  await page.locator('.court').tap()
  await expect(page.getByText('Paused. Any turn goes on.')).toBeVisible()
  const stopped = await head()
  await page.getByRole('button', { name: 'Turn left' }).tap()
  await expect.poll(head).toBeLessThan(stopped)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('swiping slides 2048 tiles without scrolling the page', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, '2048')
  const rows = () => page.locator('[data-row]').allTextContents()
  const before = await rows()
  // One of these is always possible.
  await swipe(page, '.grid', [
    [0, -90],
    [90, 0],
  ])
  await expect.poll(rows).not.toEqual(before)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('holding crosses out a square of a picture', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ owned: { nonogramCrew: 0 } }))
  await go(page, 'Nonogram')
  // Minesweeper has a cell 6 as well.
  await expect(page.getByRole('grid', { name: /^Nonogram/ })).toBeVisible()
  await hold(page, 6)
  await expect(cell(page, 6)).toHaveAccessibleName(/crossed out by you/)
  await cell(page, 6).tap()
  // By the time that another square has changed, this one would have, too.
  await cell(page, 7).tap()
  await expect(cell(page, 7)).not.toHaveAccessibleName(/open/)
  await expect(cell(page, 6), 'a cross protects against taps').toHaveAccessibleName(/crossed out/)
})

for (const theme of ['terminal', 'crt', 'editor']) {
  test(`suggested words can be tapped, ${theme}`, async ({ page }) => {
    await open(page, `/?theme=${theme}`)
    await loadSave(page, busyGame())
    const line = page.getByRole('textbox', { name: 'Command line' })
    await page.getByRole('button', { name: 'help', exact: true }).tap()
    await expect(page.getByRole('log')).toContainText('help')
    await line.fill('cd hanoi')
    await line.press('Enter')
    await expect(page.getByRole('heading', { name: /^Hanoi/ })).toBeVisible()
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(wide).toBeLessThanOrEqual(0)
  })
}

test('fingers can enter the old code', async ({ page }) => {
  await open(page)
  const session = await page.context().newCDPSession(page)
  const { width, height } = page.viewportSize()!
  const [x, y] = [width / 2, height - 200]
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] })
  const swipes = [
    [0, -1],
    [0, -1],
    [0, 1],
    [0, 1],
    [-1, 0],
    [1, 0],
    [-1, 0],
    [1, 0],
    [0, 0],
    [0, 0],
  ]
  for (const [across, down] of swipes) {
    await send('touchStart', [{ x, y }])
    for (const part of [30, 60, 90]) {
      if (across || down) await send('touchMove', [{ x: x + across! * part, y: y + down! * part }])
    }
    await send('touchEnd', [])
  }
  await expect(page.locator('.note strong', { hasText: 'Up, up, down, down' })).toBeVisible()
})
