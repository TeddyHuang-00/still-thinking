import { expect } from '@playwright/test'
import { lateGames, looks, open, still, test } from './helpers'

test.use({ hasTouch: true })

test('the Editor keeps all twelve touch tabs inside the middle pane on a tablet', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1160, height: 900 })
  await open(page, '/?theme=editor', {
    save: lateGames({ password: {}, reversi: {}, life: {} }),
  })
  const row = page.getByRole('navigation')
  const tabs = row.getByRole('button')
  await expect(tabs).toHaveCount(12)
  for (const [tab, key] of [
    [tabs.last(), '['],
    [tabs.nth(10), '['],
    [tabs.last(), ']'],
    [tabs.first(), ']'],
  ] as const) {
    await page.keyboard.press(key)
    await expect(tab).toHaveAttribute('aria-current', 'page')
    await still(page)
    const rect = (await tab.boundingBox())!
    const pane = (await row.boundingBox())!
    expect(rect.x).toBeGreaterThanOrEqual(pane.x)
    expect(rect.x + rect.width).toBeLessThanOrEqual(pane.x + pane.width + 0.5)
    expect(rect.width).toBeGreaterThanOrEqual(44)
    expect(rect.height).toBeGreaterThanOrEqual(44)
  }
})

for (const theme of looks) {
  test(`all twelve tabs have room for a thumb, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await open(page, `/de/?theme=${theme}`, {
      save: lateGames({ password: {}, reversi: {}, life: {} }),
    })
    const tabs = page.getByRole('navigation').locator('button:not(.help)')
    await expect(tabs).toHaveCount(12)
    await still(page)
    const cramped = await tabs.evaluateAll((buttons) => {
      const boxes = buttons.map((button) => button.getBoundingClientRect())
      return boxes.flatMap(({ width, height, left, right, top, bottom }, at) => {
        const overlaps = boxes
          .slice(at + 1)
          .some(
            (other) =>
              Math.min(right, other.right) - Math.max(left, other.left) > 0.5 &&
              Math.min(bottom, other.bottom) - Math.max(top, other.top) > 0.5,
          )
        return width < 44 || height < 44 || overlaps
          ? [{ tab: buttons[at]!.textContent, width, height, overlaps }]
          : []
      })
    })
    expect(cramped).toEqual([])

    // A shortcut can select a tab that's scrolled out of view.
    await page.keyboard.press('[')
    await expect(tabs.last()).toHaveAttribute('aria-current', 'page')
    await expect(tabs.last()).toBeInViewport({ ratio: 1 })
    await tabs.first().tap()
    await expect(tabs.first()).toHaveAttribute('aria-current', 'page')
    await expect(tabs.first()).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
}
