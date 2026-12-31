import { expect } from '@playwright/test'
import {
  almostSolved,
  calm,
  cell,
  go,
  lateGames,
  looks,
  NOW,
  open,
  pack,
  still,
  test,
} from './helpers'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** A saved game with other amounts, which take turns. */
function owning(name: string, ...amounts: number[]) {
  const path = join(import.meta.dirname, `../../crates/engine/tests/saves/${name}.json`)
  const save = JSON.parse(readFileSync(path, 'utf8'))
  Object.keys(save.game.stock).forEach((resource, at) => {
    save.game.stock[resource] = amounts[at % amounts.length]
  })
  save.game.clock = NOW
  return pack(save)
}

/** A game with a lot on offer and nothing to pay for it, so that every wait is long. */
const poor = () => owning('v7-second-volume', 1000)

for (const theme of looks)
  for (const path of ['/', '/zh/', '/de/'])
    test(`no words in the shop lie on others, ${theme} ${path}`, async ({ page }) => {
      await open(page, `${path}?theme=${theme}`, { save: poor() })
      await go(page, path === '/zh/' ? '数独' : 'Sudoku')
      await expect(page.locator('.sale.dear .extra').first()).toBeVisible()
      await still(page)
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
    await open(page, `/?theme=${theme}`, { save: poor() })
    const rates = page.locator('dd:has([data-stock]) small', { hasText: '/s' })
    await expect(rates.first()).toBeVisible()
    await still(page)
    for (const rate of await rates.all()) await expect(rate).toBeInViewport({ ratio: 1 })
  })

// The languages with the longest names for large numbers
for (const theme of looks)
  for (const path of ['/zh/', '/de/'])
    for (const save of ['v7', 'v7-second-volume'])
      test(`amounts stay in their places, ${theme} ${path} ${save}`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await open(page, `${path}?theme=${theme}`, {
          save: owning(save, 1.234e9, 9.876e8, 8.765e13),
        })
        const over: string[] = []
        for (const width of [320, 360, 390, 768, 1024, 1152, 1440]) {
          await page.setViewportSize({ width, height: 900 })
          await still(page)
          const found = await page.locator('dl > div:has([data-stock])').evaluateAll((places) =>
            places.flatMap((place) => {
              const end = place.getBoundingClientRect().right
              const edge = parseFloat(getComputedStyle(place).borderRightWidth)
              return [...place.querySelectorAll('strong, small')].flatMap((amount) => {
                const range = document.createRange()
                range.selectNodeContents(amount)
                const beyond = range.getBoundingClientRect().right - (end - edge)
                return beyond > 0.5 ? [`${amount.textContent} by ${beyond.toFixed(1)}`] : []
              })
            }),
          )
          over.push(...found.map((one) => `${width}: ${one}`))

          // Smaller amounts must not pull up what follows.
          const pulled = await page.locator('dl:has(> div [data-stock])').evaluate((row) => {
            const before = row.getBoundingClientRect().height
            for (const one of row.querySelectorAll<HTMLElement>('[style]')) one.style.fontSize = ''
            return Math.round(row.getBoundingClientRect().height - before)
          })
          if (pulled) over.push(`${width}: ${pulled} less high`)
        }
        expect(over).toEqual([])
      })

for (const theme of looks)
  for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/'])
    test(`no page is wider than its window, ${theme} ${path}`, async ({ page }) => {
      await open(page, `${path}?theme=${theme}`, { save: poor() })
      const wide: string[] = []
      for (const which of ['last', 'first']) {
        const pages = page.locator('nav button:not(.help):visible')
        const button = which === 'first' ? pages.first() : pages.last()
        await button.evaluate((one: HTMLElement) => one.click())
        await expect(button).toHaveAttribute('aria-current', 'page')
        for (const width of [320, 768, 1152]) {
          await page.setViewportSize({ width, height: 900 })
          await still(page)
          const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
          if (over > 0) wide.push(`${width} ${which}: ${over}`)
        }
      }
      expect(wide).toEqual([])
    })

for (const theme of looks)
  for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/'])
    test(`there is room for all games in the header, ${theme} ${path}`, async ({ page }) => {
      await open(page, `${path}?theme=${theme}`, {
        save: lateGames({ password: {}, reversi: {}, life: {} }),
        copied: true,
      })
      // The copy in a file has a button of its own.
      await expect(page.getByRole('button', { name: /mine\.txt/ })).toBeVisible()
      const problems: string[] = []
      for (const which of [8, 9, 10]) {
        await page.locator('nav button:not(.help)').nth(which).click()
        for (const width of [320, 390, 768, 1100, 1440, 1920]) {
          await page.setViewportSize({ width, height: 900 })
          await still(page)
          const found = await page.evaluate(() => {
            const nav = document.querySelector('nav')!
            const tabs = [...nav.querySelectorAll('button')]
            const others = [...document.querySelectorAll('header :is(h1, button, [data-stock])')]
            const touch = (one: Element, other: Element) => {
              const [a, b] = [one.getBoundingClientRect(), other.getBoundingClientRect()]
              const across = Math.min(a.right, b.right) - Math.max(a.left, b.left)
              return across > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            }
            const over = document.documentElement.scrollWidth - innerWidth
            return [
              ...(over > 0 ? [`${over} wider than the window`] : []),
              ...tabs.flatMap((tab) =>
                others
                  .filter((other) => !nav.contains(other) && touch(tab, other))
                  .map((other) => `${tab.textContent} on ${other.textContent}`),
              ),
            ]
          })
          problems.push(...found.map((problem) => `${width}: ${problem}`))
        }
      }
      expect(problems).toEqual([])
    })

for (const theme of looks)
  test(`what a win pays rises behind the header, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 420 })
    await open(page, `/?theme=${theme}`, { save: almostSolved() })
    await expect(cell(page, 63)).toBeVisible()
    await cell(page, 63).click()
    await expect(page.locator('[data-gain]')).toBeAttached()
    await calm(page)
    const above = await page.evaluate(() => {
      const gain = document.querySelector<HTMLElement>('[data-gain]')!
      for (const rise of gain.getAnimations()) {
        rise.pause()
        rise.currentTime = 300
      }
      gain.style.pointerEvents = 'auto'
      // Enough to scroll, even with a single board and nothing in the shop.
      document.body.style.paddingBottom = '100vh'
      const { left, width } = gain.getBoundingClientRect()
      const x = left + width / 2
      const headers = [...document.querySelectorAll('body *')].filter((one) => {
        const { position, top } = getComputedStyle(one)
        const { left, right } = one.getBoundingClientRect()
        return position === 'sticky' && parseFloat(top) < 40 && left < x && x < right
      })
      const middle = (of: Element) => {
        const { top, height } = of.getBoundingClientRect()
        return top + height / 2
      }
      return headers.map((header) => {
        const apart = () => middle(gain) - middle(header)
        // It may come along until it reaches the top.
        for (let time = 0; time < 9; time++) scrollBy({ top: apart(), behavior: 'instant' })
        if (Math.abs(apart()) > 4) return 'nothing'
        const at = document.elementFromPoint(x, middle(header))
        return at && gain.contains(at) ? 'the gain' : 'the header'
      })
    })
    // The editor scrolls its panes instead.
    expect(above).toEqual(theme === 'editor' ? [] : ['the header'])
  })
