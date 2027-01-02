import { expect, type Locator, type Page } from '@playwright/test'
import { busyGame, calm, loadSave, NOW, open, pass, still, test, visit } from './helpers'

const box = (page: Page) => page.locator('aside .says')
const words = (page: Page) => box(page).locator('.words')
const answers = (says: Locator) => says.locator('.answers button')
/** Firefox has nothing to draw with where there is no screen, so a picture stands in. */
const cannotDraw = () => test.info().project.name === 'firefox'
const picture = '.actor canvas, .actor img'

async function enter(page: Page, path = '/', save = busyGame({ stock: { alloy: 0 } })) {
  await open(page, '/?theme=novel')
  await loadSave(page, save)
  if (path !== '/') await visit(page, `${path}?theme=novel`)
}

/** Taps the box until there is a question. */
async function ask(says: Locator) {
  for (let taps = 0; taps < 40 && (await answers(says).count()) === 0; taps++) {
    await says.locator('.next').click()
    await calm(says.page())
  }
  await expect(answers(says)).toHaveCount(2)
}

test('a story begins with somebody who says something', async ({ page }) => {
  await enter(page)
  await expect(page.locator('aside').locator(picture).first()).toBeVisible()
  await expect(words(page)).not.toBeEmpty()
  await expect(page.locator('main h2').first()).toContainText('Minesweeper')
  await expect(page.locator('main')).toContainText('Chapter I')
})

test('a picture stands in where nothing can be drawn', async ({ page }) => {
  await enter(page)
  const [drawn, instead] = cannotDraw() ? [0, 1] : [1, 0]
  await expect(page.locator('aside .actor canvas')).toHaveCount(drawn)
  await expect(page.locator('aside .actor img')).toHaveCount(instead)
})

test('a tap ends a line, and another one brings the next', async ({ page }) => {
  await enter(page)
  const next = page.getByRole('button', { name: 'Go on' })
  const rest = words(page).locator('.rest')
  await expect(rest, 'every line ends by itself').toBeEmpty()
  const before = await words(page).textContent()
  await page.evaluate(() => window.halt(true))
  await next.click()
  await expect(words(page)).not.toHaveText(before!)
  await expect(rest).not.toBeEmpty()
  const line = await words(page).textContent()
  await next.click()
  await expect(rest).toBeEmpty()
  await expect(words(page)).toHaveText(line!)
})

test('whoever is there holds still, and fades from one picture to the next', async ({ page }) => {
  test.skip(cannotDraw(), 'nothing can be drawn')
  await enter(page)
  const pictures = page.locator('aside .album canvas')
  const seen = () => pictures.last().evaluate((it: HTMLCanvasElement) => it.toDataURL())
  await still(page)
  const before = await seen()
  await pass(page, 2)
  await still(page)
  expect(await seen()).toBe(before)
  await page.locator('aside .poke').click()
  await expect.poll(seen).not.toBe(before)
  for (let taps = 0; taps < 10; taps++) await page.getByRole('button', { name: 'Go on' }).click()
  await still(page)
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
    await page.setViewportSize({ width, height })
    // Without it, every line would have to be ended first.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await enter(page, '/de/')
    await ask(box(page))
    // Saying nothing becomes an answer, too.
    await pass(page, 9)
    await expect(answers(box(page))).toHaveCount(3)
    await still(page)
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
  await pass(page, 10)
  await expect(amount).not.toHaveText(before!)
  await ask(bare)
  await answers(bare).first().click()
  await page.keyboard.press('Escape')
  await expect(bare).toBeHidden()
  await expect(hide).toBeFocused()
  await expect(page.locator('aside').locator(picture).first()).toBeVisible()
})

for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/', '/ru/'])
  test(`nothing moves on a phone, however much is said, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await enter(page, path)
    await expect(words(page)).not.toBeEmpty()
    const heights = new Set<number>()
    for (const width of [390, 375, 360]) {
      await page.setViewportSize({ width, height: 844 })
      for (let i = 0; i < 12; i++) {
        await still(page)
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
  await enter(page, '/', busyGame({ clock: NOW - 30 * 3600 * 1000 }))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  await expect(report.locator(picture).first()).toBeVisible()
  const said = report.locator('.greeting p')
  await expect(said).not.toBeEmpty()
  await still(page)
  const next = report.locator('.greeting + *')
  const end = await said.evaluate((one) => one.getBoundingClientRect().bottom)
  expect(end).toBeLessThanOrEqual((await next.boundingBox())!.y + 1)
})

for (const { name, density, files } of [
  {
    name: 'a large and dense screen gets the finest drawings',
    density: 2,
    files: ['atlas', 'atlas-fine'],
  },
  { name: 'other screens are spared the finest drawings', density: 1, files: ['atlas'] },
])
  test.describe('drawings', () => {
    test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: density })

    test(name, async ({ page }) => {
      test.skip(cannotDraw(), 'nothing can be drawn')
      const drawings = new Set<string>()
      page.on('response', (answer) => {
        const [file] = /atlas(-fine)?(?=-[^/]*\.avif$)/.exec(answer.url()) ?? []
        if (file) drawings.add(file)
      })
      await enter(page)
      await expect(page.locator('aside').locator(picture).first()).toBeVisible()
      await calm(page)
      expect([...drawings].sort()).toEqual(files)
    })
  })
