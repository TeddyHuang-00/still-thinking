import { expect, type Locator, type Page } from '@playwright/test'
import { busyGame, loadSave, open, test } from './helpers'

const box = (page: Page) => page.locator('aside .says')
const words = (page: Page) => box(page).locator('.words')
const answers = (says: Locator) => says.locator('.answers button')
const picture = 'canvas, .actor img'

async function enter(page: Page, path = '/', save = busyGame({ stock: { alloy: 0 } })) {
  await open(page, '/?theme=novel')
  await loadSave(page, save)
  if (path !== '/') await page.goto(`${path}?theme=novel`)
}

/** Taps the box until there is a question. */
const ask = (says: Locator) =>
  expect(async () => {
    if ((await answers(says).count()) === 0) await says.locator('.next').click({ timeout: 1000 })
    expect(await answers(says).count()).toBeGreaterThan(0)
  }).toPass()

test('a story begins with somebody who says something', async ({ page }) => {
  await enter(page)
  await expect(page.locator('aside').locator(picture).first()).toBeVisible()
  await expect(words(page)).not.toBeEmpty()
  await expect(page.locator('main h2').first()).toContainText('Minesweeper')
  await expect(page.locator('main')).toContainText('Chapter I')
})

test('a tap ends a line, and another one brings the next', async ({ page }) => {
  await enter(page)
  const next = page.getByRole('button', { name: 'Go on' })
  const rest = words(page).locator('.rest')
  await expect(async () => {
    const before = await words(page).textContent()
    await next.click()
    const line = await words(page).textContent()
    expect(line).not.toBe(before)
    await expect(rest).not.toBeEmpty({ timeout: 100 })
    await next.click()
    await expect(rest).toBeEmpty({ timeout: 100 })
    expect(await words(page).textContent()).toBe(line)
  }).toPass()
})

test('whoever is there holds still, and fades from one picture to the next', async ({ page }) => {
  await enter(page)
  const pictures = page.locator('aside .album canvas')
  const seen = () => pictures.last().evaluate((it: HTMLCanvasElement) => it.toDataURL())
  test.skip((await page.locator('aside .actor img').count()) > 0, 'nothing can be drawn')
  // Before anybody has to say something again
  await expect(async () => {
    const before = await seen()
    await page.waitForTimeout(700)
    expect(await seen()).toBe(before)
    await page.locator('aside .poke').click()
    expect(await seen()).not.toBe(before)
  }).toPass()
  await expect(pictures).toHaveCount(1)
  for (let taps = 0; taps < 10; taps++) await page.getByRole('button', { name: 'Go on' }).click()
  await page.waitForTimeout(500)
  await expect(pictures).toHaveCount(1)
})

test('a question stands until there is an answer', async ({ page }) => {
  await enter(page)
  await ask(box(page))
  await expect(words(page)).toContainText('Are you still thinking?')
  // Whoever is poked keeps the question in mind.
  await page.locator('aside .poke').click()
  await page.locator('aside .poke').click()
  await expect(words(page)).toContainText('Are you still thinking?')
  await answers(box(page)).first().click()
  await expect(answers(box(page))).toHaveCount(0)
  await expect(words(page)).toContainText('Good. Me too.')
})

for (const [width, height] of [
  [390, 844],
  [1024, 768],
  [1280, 800],
  [1440, 900],
] as const)
  test(`answers hide nothing of the game, ${width}`, async ({ page }) => {
    test.slow()
    await page.setViewportSize({ width, height })
    // Without it, every line would have to be ended first.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await enter(page, '/de/')
    await ask(box(page))
    await expect(answers(box(page))).toHaveCount(3, { timeout: 12_000 })
    const main = (await page.locator('main').boundingBox())!
    for (const answer of await answers(box(page)).all()) {
      await expect(answer).toBeInViewport({ ratio: 1 })
      const { x, y, width, height } = (await answer.boundingBox())!
      const apart = x + width <= main.x || y + height <= main.y
      expect(apart, JSON.stringify([x, y, width, height, main])).toBe(true)
      expect(await answer.evaluate((one) => one.scrollWidth - one.clientWidth)).toBeLessThan(2)
    }
  })

test('there can be nothing but the picture while the game goes on', async ({ page }) => {
  await enter(page)
  const hide = page.getByRole('button', { name: 'Hide the page' })
  await hide.click()
  const bare = page.getByRole('dialog', { name: 'Claudia' })
  await expect(bare.locator(picture).first()).toBeVisible()
  await expect(page.locator('.actor')).toHaveCount(1)
  const amount = bare.locator('[data-stock="alloy"]')
  const before = await amount.textContent()
  await expect(amount).not.toHaveText(before!, { timeout: 15_000 })
  await ask(bare)
  await answers(bare).first().click()
  await page.keyboard.press('Escape')
  await expect(bare).toBeHidden()
  await expect(hide).toBeFocused()
  await expect(page.locator('aside').locator(picture).first()).toBeVisible()
})

for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/'])
  test(`nothing moves on a phone, however much is said, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await enter(page, path)
    await expect(words(page)).not.toBeEmpty()
    const heights = new Set<number>()
    for (const width of [390, 375, 360]) {
      await page.setViewportSize({ width, height: 844 })
      for (let i = 0; i < 12; i++) {
        heights.add(Math.round((await box(page).boundingBox())!.height))
        const some = answers(box(page))
        if (await some.count()) await some.first().click()
        else await box(page).locator('.next').click()
      }
    }
    expect([...heights]).toHaveLength(1)
  })

test('whoever comes back is greeted where there is room for all of it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await enter(page, '/', busyGame({ clock: Date.now() - 30 * 3600 * 1000 }))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  await expect(report.locator(picture).first()).toBeVisible()
  const said = report.locator('.greeting p')
  await expect(said).not.toBeEmpty()
  const next = report.locator('.greeting + *')
  const end = await said.evaluate((one) => one.getBoundingClientRect().bottom)
  expect(end).toBeLessThanOrEqual((await next.boundingBox())!.y + 1)
})

for (const { name, density, large } of [
  { name: 'a large and dense screen gets the finest drawings', density: 2, large: true },
  { name: 'other screens are spared the finest drawings', density: 1, large: false },
]) {
  test(name, async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: density,
    })
    const drawings: string[] = []
    page.on('response', (answer) => {
      const [file] = /atlas(-fine)?(?=-[^/]*\.avif$)/.exec(answer.url()) ?? []
      if (file) drawings.push(file)
    })
    await enter(page)
    await expect(page.locator('aside').locator(picture).first()).toBeVisible()
    test.skip((await page.locator('aside .actor img').count()) > 0, 'nothing can be drawn')
    await expect.poll(() => drawings).toContain('atlas')
    if (large) await expect.poll(() => drawings).toContain('atlas-fine')
    else expect(drawings).not.toContain('atlas-fine')
    await page.close()
  })
}
