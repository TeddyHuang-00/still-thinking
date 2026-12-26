import { expect, test, type Page } from '@playwright/test'
import { busyGame, cell, go, loadSave, open } from './helpers'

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

test('swiping slides 2048 tiles without scrolling the page', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, '2048')
  const rows = () => page.locator('[data-row]').allTextContents()
  const before = await rows()
  const box = (await page.locator('.grid').boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  const session = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] })
  // One of these is always possible.
  for (const [dx, dy] of [
    [0, -90],
    [90, 0],
  ] as const) {
    await send('touchStart', [{ x, y }])
    for (const part of [0.3, 0.6, 1]) {
      await send('touchMove', [{ x: x + dx * part, y: y + dy * part }])
    }
    await send('touchEnd', [])
  }
  await expect.poll(rows).not.toEqual(before)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})
