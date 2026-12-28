import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  busyGame,
  cell,
  go,
  loadSave,
  open,
  openMenu,
  release,
  test,
} from './helpers'

declare global {
  interface Window {
    tones: number
    chip?: BaseAudioContext
  }
}

/** Nobody listens here, so count the tones instead. */
async function openWithEars(page: Page) {
  await page.addInitScript(() => {
    window.tones = 0
    const make = BaseAudioContext.prototype.createBufferSource
    BaseAudioContext.prototype.createBufferSource = function () {
      window.tones++
      window.chip = this
      return make.call(this)
    }
  })
  await open(page)
}

const tones = (page: Page) => page.evaluate(() => window.tones)
const state = (page: Page) => page.evaluate(() => window.chip?.state)
const mute = (page: Page) => page.getByRole('button', { name: 'Turn sound off' })
const unmute = (page: Page) => page.getByRole('button', { name: 'Turn sound on' })

test('music starts with the first click, and can be switched off for good', async ({ page }) => {
  await openWithEars(page)
  expect(await tones(page), 'silent until then').toBe(0)
  await cell(page, 27).click()
  await expect.poll(() => tones(page)).toBeGreaterThan(5)
  expect(await state(page)).toBe('running')

  await mute(page).click()
  await expect.poll(() => state(page)).toBe('suspended')
  const last = await tones(page)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(400)
  expect(await tones(page)).toBe(last)

  await page.reload()
  await expect(unmute(page)).toBeVisible()
  await cell(page, 27).click()
  await page.waitForTimeout(400)
  expect(await tones(page)).toBe(0)
  await page.keyboard.press('m')
  await expect(mute(page)).toBeVisible()
  await expect.poll(() => tones(page)).toBeGreaterThan(5)
})

test('effects are heard without music as well', async ({ page }) => {
  await openWithEars(page)
  await loadSave(page, almostSolved())
  await openMenu(page, 'Sound')
  await page.getByRole('slider', { name: 'Music' }).fill('0')
  await page.getByRole('button', { name: 'Close' }).click()
  // Whatever still sounds from before.
  await page.waitForTimeout(1200)
  const before = await tones(page)
  await page.waitForTimeout(500)
  expect(await tones(page)).toBe(before)
  await cell(page, 63).click()
  await expect.poll(() => tones(page)).toBeGreaterThan(before + 3)

  await page.reload()
  await openMenu(page, 'Sound')
  await expect(page.getByRole('slider', { name: 'Music' })).toHaveValue('0')
  await expect(page.getByRole('slider', { name: 'Effects' })).toHaveValue('0.7')
})

test('every page has music', async ({ page }) => {
  await openWithEars(page)
  await loadSave(page, busyGame())
  for (const name of [
    '2048',
    'Hanoi',
    'Snake',
    'Sudoku',
    'Pipes',
    'Nonogram',
    'Arrows',
    'Training',
  ]) {
    await go(page, name)
    await expect(page.locator('main h2').first()).toBeVisible()
    const before = await tones(page)
    await expect.poll(() => tones(page), name).toBeGreaterThan(before + 4)
  }
})

test('music that is gone since a new release comes with that release', async ({ page }) => {
  const music = /assets\/band-.*\.js/
  await page.route(music, async (route) => {
    await release(page, () => page.unroute(music))
    await route.fulfill({ status: 404 })
  })
  await openWithEars(page)
  await expect(page.locator('script[src*="../assets/main-"]')).toBeAttached()
  await cell(page, 27).click()
  await expect.poll(() => tones(page)).toBeGreaterThan(5)
})

test('sound that got stuck goes on with the next touch', async ({ page }) => {
  await openWithEars(page)
  await cell(page, 27).click()
  await expect.poll(() => tones(page)).toBeGreaterThan(5)
  await page.evaluate(() => {
    const context = window.chip as AudioContext
    const suspend = context.suspend.bind(context)
    const stopped = context.currentTime
    Object.defineProperty(context, 'currentTime', { get: () => stopped, configurable: true })
    context.suspend = () => {
      Reflect.deleteProperty(context, 'currentTime')
      return suspend()
    }
  })
  const clock = () => page.evaluate(() => window.chip!.currentTime)
  await page.waitForTimeout(600)
  await page.keyboard.press('ArrowRight')
  const stopped = await clock()
  await page.waitForTimeout(600)
  expect(await clock(), 'still stuck').toBe(stopped)
  await page.keyboard.press('ArrowRight')
  await expect.poll(clock).toBeGreaterThan(stopped)
  await expect.poll(() => state(page)).toBe('running')
})

test('phones whose silent mode mutes the game say so', async ({ page, isMobile }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } }),
  )
  await open(page)
  await openMenu(page, 'Sound')
  const note = page.getByText('Silent mode mutes the game as well.')
  await expect(note).toBeVisible({ visible: isMobile })
})

/** As if the player had gone to another tab, or come back. */
const look = (page: Page, away: boolean) =>
  page.evaluate((away) => {
    Object.defineProperty(document, 'hidden', { get: () => away, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, away)

test('music stops in the background, unless the player wants it to go on', async ({ page }) => {
  await openWithEars(page)
  await loadSave(page, busyGame())
  await cell(page, 27).click({ force: true })
  await expect.poll(() => state(page)).toBe('running')
  await look(page, true)
  await expect.poll(() => state(page)).toBe('suspended')
  await look(page, false)
  await expect.poll(() => state(page)).toBe('running')

  await openMenu(page, 'Sound')
  const background = page.getByRole('switch', { name: /^Music in the background/ })
  await expect(background).not.toBeChecked()
  await background.click()
  await expect(background).toBeChecked()
  await look(page, true)
  await page.waitForTimeout(500)
  const before = await tones(page)
  await expect.poll(() => tones(page)).toBeGreaterThan(before + 5)
  expect(await state(page)).toBe('running')
  await look(page, false)

  // Without music, there is nothing to stay for.
  await page.getByRole('slider', { name: 'Music' }).fill('0')
  await look(page, true)
  await expect.poll(() => state(page)).toBe('suspended')

  await page.reload()
  await openMenu(page, 'Sound')
  await expect(background).toBeChecked()
})
