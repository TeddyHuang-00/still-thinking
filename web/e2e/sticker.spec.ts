import { expect } from '@playwright/test'
import { almostSolved, cell, looks, open, pass, still, test } from './helpers'

test.use({ hasTouch: true })

for (const theme of looks) {
  test(`Menu is tappable while a new sticker is on screen, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await open(page, `/?theme=${theme}`, { save: almostSolved() })
    // Let the sticker for changing the look leave first.
    await pass(page, 6)
    await cell(page, 63).tap()
    await expect(page.getByRole('button', { name: /New sticker/ })).toBeVisible()
    await still(page)
    const menu = page.getByRole('button', { name: 'Menu', exact: true })
    await menu.scrollIntoViewIfNeeded()
    await still(page)
    const reachable = await menu.evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    })
    expect(reachable).toBe(true)
    await menu.tap()
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  })
}
