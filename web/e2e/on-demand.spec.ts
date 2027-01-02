import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  open,
  still,
  stock,
  test,
  upgrade,
} from './helpers'

for (const connection of [{ saveData: true }, { effectiveType: '2g' }]) {
  test(`only the visible game downloads on a limited connection, ${Object.keys(connection)[0]}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => Object.defineProperty(navigator, 'connection', { value }),
      connection,
    )
    const paths: string[] = []
    page.on('request', (request) => paths.push(new URL(request.url()).pathname))
    await open(page, '/', { save: busyGame() })
    const games = () =>
      paths.filter((path) =>
        /\/(Merge|Tower|Snake|Sudoku|Pipes|Arrows|Nonogram|Password|Reversi|Life|Progress|Menu)-[^/]+\.js$/.test(
          path,
        ),
      )
    expect(games()).toEqual([])
    await go(page, '2048')
    await expect(page.getByRole('heading', { name: /Refinery #/ })).toBeVisible()
    await calm(page)
    expect(games()).toEqual([expect.stringContaining('/Merge-')])
  })
}

test('a first win can pay out before the shop descriptions arrive', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  const words = /\/assets\/upgrades-[^/]+\.js$/
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(words, async (route) => {
    await held
    await route.fallback()
  })
  const asked = page.waitForRequest(words)
  const opening = open(page, '/', { save: almostSolved() })
  const hint = page.getByRole('button', { name: 'See first upgrade · Purer quartz' })
  try {
    await cell(page, 63).click()
    await asked
    await expect(stock(page, 'ore')).toHaveText('216')
    await expect(hint).toBeHidden()
  } finally {
    release()
    await opening
  }
  await hint.click()
  await expect(upgrade(page, 'minesYield')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(stock(page, 'ore')).toHaveText('156')
})

const artwork = /\/assets\/artist\.svelte-[^/]+\.js$/

async function holdArtwork(page: Page) {
  let finish = () => {}
  const held = new Promise<void>((resolve) => (finish = resolve))
  await page.route(artwork, async (route) => {
    await held
    await route.fallback()
  })
  return { finish, asked: page.waitForRequest(artwork) }
}

test('agent artwork can arrive without moving the power switch', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const { finish, asked } = await holdArtwork(page)
  const opening = open(page, '/?theme=terminal', { save: busyGame({ owned: { plug: 1 } }) })
  const power = page.getByRole('switch', { name: /^Plug in these agents/ })
  const position = () => power.evaluate((el) => el.getBoundingClientRect().y + window.scrollY)
  let before: number
  try {
    await expect(power).toBeVisible()
    await power.scrollIntoViewIfNeeded()
    await asked
    await expect(page.getByRole('heading', { name: 'Your 2 agents' })).toBeVisible()
    await calm(page, artwork)
    await page.evaluate(() => document.fonts.ready)
    before = await position()
  } finally {
    finish()
    await opening
  }
  const canvas = page.locator('.boards canvas').first()
  await expect
    .poll(() =>
      canvas.evaluate((el: HTMLCanvasElement) => {
        const { width, height } = el
        return el.getContext('2d')!.getImageData(0, 0, width, height).data.some(Boolean)
      }),
    )
    .toBe(true)
  await still(page)
  expect(await position()).toBeCloseTo(before, 0)
})

test('agent boards download separately from the board and 2048 spending controls', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  await open(page)
  const { finish, asked } = await holdArtwork(page)
  const opening = loadSave(page, busyGame())
  try {
    await asked
    await expect(cell(page, 0)).toBeVisible()
    await page.getByRole('navigation').getByRole('button', { name: '2048' }).click()
    const keep = page.getByRole('radio', { name: 'Save it' })
    await page.locator('label', { has: keep }).click()
    await expect(keep).toBeChecked()
  } finally {
    finish()
    await opening
  }
  await expect(page.getByRole('heading', { name: 'Your 2 agents' })).toBeVisible()
})

test('a slow queue cannot hold the board hostage', async ({ page }) => {
  let finish = () => {}
  const waiting = new Promise<void>((resolve) => (finish = resolve))
  const queue = /\/assets\/Queue-[^/]+\.js$/
  await page.route(queue, async (route) => {
    await waiting
    await route.continue()
  })
  const asked = page.waitForRequest(queue)
  const opening = open(page, '/', { save: busyGame({ owned: { queue: 1 } }) })
  try {
    await asked
    await expect(cell(page, 0)).toBeVisible()
  } finally {
    finish()
    await opening
  }
  await expect(page.getByRole('heading', { name: 'Queue' })).toBeAttached()
})
