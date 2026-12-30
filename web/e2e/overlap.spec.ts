import { expect } from '@playwright/test'
import { almostSolved, cell, go, loadSave, open, pack, test } from './helpers'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** A game with a lot on offer and nothing to pay for it, so that every wait is long. */
function poor() {
  const path = join(import.meta.dirname, '../../crates/engine/tests/saves/v5-second-volume.json')
  const save = JSON.parse(readFileSync(path, 'utf8'))
  for (const name in save.game.stock) save.game.stock[name] = 1000
  save.game.clock = Date.now()
  return pack(save)
}

const looks = [
  'book',
  'terminal',
  'crt',
  'editor',
  'research',
  'garden',
  'toybox',
  'film',
  'stream',
  'novel',
]

for (const theme of looks)
  for (const path of ['/', '/zh/', '/de/'])
    test(`no words in the shop lie on others, ${theme} ${path}`, async ({ page }) => {
      await open(page)
      await loadSave(page, poor())
      await expect(
        page.getByRole('navigation').getByRole('button', { name: 'Sudoku' }),
      ).toBeVisible()
      // The game writes itself down when the page is left.
      await page.goto(`${path}?theme=${theme}`)
      await go(page, path === '/zh/' ? '数独' : 'Sudoku')
      await expect(page.locator('.sale.dear .extra').first()).toBeVisible()
      const overlaps = await page.locator('.sale').evaluateAll((sales) =>
        sales.flatMap((sale) => {
          const lines = [...sale.querySelectorAll('.name, .price b, .effect, .extra')].map(
            (part) => {
              const range = document.createRange()
              range.selectNodeContents(part)
              return [...range.getClientRects()].filter(({ width }) => width > 0)
            },
          )
          const cross = (a: DOMRect, b: DOMRect) =>
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > a.height / 2
          const meet = lines.some((part, at) =>
            lines.slice(at + 1).some((other) => part.some((a) => other.some((b) => cross(a, b)))),
          )
          return meet ? [sale.textContent] : []
        }),
      )
      expect(overlaps).toEqual([])
    })

for (const theme of looks)
  test(`a phone shows what comes in each second, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page)
    await loadSave(page, poor())
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Sudoku' })).toBeVisible()
    await page.goto(`/?theme=${theme}`)
    const rates = page.locator('dd:has([data-stock]) small', { hasText: '/s' })
    await expect(rates.first()).toBeVisible()
    for (const rate of await rates.all()) await expect(rate).toBeInViewport({ ratio: 1 })
  })

for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/'])
  test(`no page is wider than its window, ${path}`, async ({ page }) => {
    test.setTimeout(120_000)
    await open(page)
    await loadSave(page, poor())
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Sudoku' })).toBeVisible()
    const wide: string[] = []
    for (const theme of looks) {
      await page.goto(`${path}?theme=${theme}`)
      await expect(page.locator('nav button').last()).toBeVisible()
      for (const width of [320, 768, 1152]) {
        await page.setViewportSize({ width, height: 900 })
        for (const which of ['first', 'last']) {
          await page.evaluate((which) => {
            const pages = [...document.querySelectorAll<HTMLElement>('nav button:not(.help)')]
            pages.at(which === 'first' ? 0 : -1)!.click()
          }, which)
          const over = () =>
            page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth))
          await expect
            .poll(over, { timeout: 2000 })
            .toBe(0)
            .catch(async () => wide.push(`${theme} ${width} ${which}: ${await over()}`))
        }
      }
    }
    expect(wide).toEqual([])
  })

for (const theme of looks)
  test(`what a win pays rises behind the header, ${theme}`, async ({ page }) => {
    // Small enough to scroll, even with a single board and nothing in the shop.
    await page.setViewportSize({ width: 1280, height: 420 })
    await open(page, `/?theme=${theme}`)
    await loadSave(page, almostSolved())
    await expect(cell(page, 63)).toBeVisible()
    await cell(page, 63).click()
    await expect(page.locator('[data-gain]')).toBeAttached()
    const above = await page.evaluate(() => {
      const gain = document.querySelector<HTMLElement>('[data-gain]')!
      for (const animation of gain.getAnimations()) animation.pause()
      gain.style.pointerEvents = 'auto'
      const amounts = document.querySelector('[data-stock]')!
      const place = () => gain.getBoundingClientRect()
      const middle = (box: DOMRect) => box.top + box.height / 2
      scrollBy({
        top: middle(place()) - middle(amounts.getBoundingClientRect()),
        behavior: 'instant',
      })
      const y = middle(amounts.getBoundingClientRect())
      // Some looks scroll their panes, or have the amounts elsewhere.
      if (Math.abs(middle(place()) - y) > 4) return []
      const { left, width } = place()
      const at = document.elementFromPoint(left + width / 2, y)
      return at && gain.contains(at) ? [at.outerHTML] : []
    })
    expect(above).toEqual([])
  })
