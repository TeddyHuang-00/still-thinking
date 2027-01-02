import { expect } from '@playwright/test'
import {
  almostSolved,
  cell,
  go,
  lateGames,
  looks,
  open,
  sample,
  still,
  test,
  upgrade,
} from './helpers'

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

for (const theme of ['crt', 'terminal', 'editor']) {
  test(`keyboard focus stays above the command line, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await open(page, `/ja/?theme=${theme}`, { save: almostSolved() })
    await cell(page, 63).tap()
    const hint = page.locator('.suggestion button')
    await expect(hint).toBeVisible()
    await still(page)
    await page.locator('.next button').focus()
    await page.keyboard.press('Tab')
    await expect(hint).toBeFocused()
    await still(page)
    const visible = await hint.evaluate((button) => {
      const rect = button.getBoundingClientRect()
      return rect.bottom <= document.querySelector('footer')!.getBoundingClientRect().top
    })
    expect(visible).toBe(true)
    await page.keyboard.press('Enter')
    await expect(upgrade(page, 'minesYield')).toBeFocused()
  })
}

// A focused square can be in the viewport but behind a tab, a caption or the stock.
for (const [theme, width, height] of [
  ['novel', 320, 568],
  ['stream', 1024, 610],
  ['book', 820, 740],
  ['crt', 320, 568],
] as const) {
  test(`arrow keys keep the selected square in sight, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page, `/?theme=${theme}`, {
      save: lateGames({ password: {}, reversi: {}, life: {} }),
    })
    await go(page, 'Reversi')
    await still(page)
    await cell(page, 0).focus()
    let square = 0
    for (const direction of [1, -1]) {
      // Approach the board from both ends of the page.
      await page.evaluate(
        (down) => window.scrollTo(0, down ? 0 : document.body.scrollHeight),
        direction === 1,
      )
      for (let row = 1; row < 8; row++) {
        await page.keyboard.press(direction === 1 ? 'ArrowDown' : 'ArrowUp')
        square += direction * 8
        const selected = cell(page, square)
        await expect(selected).toBeFocused()
        const visible = await selected.evaluate(async (button) => {
          await window.frame()
          await window.frame()
          const { x, y, width, height } = button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        })
        expect(visible, `square ${square} is covered`).toBe(true)
      }
    }
  })
}

for (const theme of looks) {
  test(`landscape controls leave room to play the whole board, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 })
    await open(page, `/de/?theme=${theme}`, {
      save: lateGames({ mines: sample('-new').game.mines, password: {}, reversi: {}, life: {} }),
    })
    const board = page.getByRole('grid').first()
    await expect(board.locator('[data-cell]')).toHaveCount(64)
    for (const [width, height] of [
      [667, 375],
      [844, 390],
    ] as const) {
      await page.setViewportSize({ width, height })
      await still(page)
      await board.evaluate((grid) => grid.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await still(page)
      // Intersection alone misses controls that cover a square but leave it in the viewport.
      const blocked = await board.locator('[data-cell]').evaluateAll((cells) =>
        cells.flatMap((cell) => {
          const { x, y, width, height } = cell.getBoundingClientRect()
          const hit = document.elementFromPoint(x + width / 2, y + height / 2)
          return cell.contains(hit) ? [] : [cell.getAttribute('data-cell')]
        }),
      )
      expect(blocked, `${width} × ${height}`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    const tabs = page.getByRole('navigation').locator('button:not(.help)')
    await tabs.last().tap()
    await expect(tabs.last()).toHaveAttribute('aria-current', 'page')
  })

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
