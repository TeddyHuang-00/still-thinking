import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  open,
  openMenu,
  pass,
  release,
  reload,
  test,
} from './helpers'

declare global {
  interface Window {
    tones: number
    chip?: BaseAudioContext
  }
}

// Music is a matter of milliseconds.
test.use({ least: 1 })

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

for (const connection of [{ saveData: true }, { effectiveType: '3g' }]) {
  test(`on ${Object.keys(connection)[0]} sound waits for the first interaction`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => Object.defineProperty(navigator, 'connection', { value }),
      connection,
    )
    const downloads: string[] = []
    page.on('request', (request) => {
      if (/\/assets\/(band|cues)-/.test(request.url())) downloads.push(request.url())
    })
    await openWithEars(page)
    await pass(page, 5)
    expect(downloads).toEqual([])
    await cell(page, 27).click()
    await calm(page)
    await pass(page, 1)
    expect(await tones(page)).toBeGreaterThan(5)
  })
}

test('a busy audio device leaves the game playable and can be tried again', async ({ page }) => {
  await page.addInitScript(() => {
    const available = window.AudioContext
    window.AudioContext = new Proxy(available, {
      construct() {
        window.AudioContext = available
        throw new DOMException('Device unavailable', 'NotSupportedError')
      },
    })
  })
  await openWithEars(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await expect(unmute(page)).toBeVisible()
  await unmute(page).click()
  await calm(page)
  await pass(page, 1)
  expect(await tones(page)).toBeGreaterThan(5)
  await expect(mute(page)).toBeVisible()
})

test('music starts with the first click, and can be switched off for good', async ({ page }) => {
  await openWithEars(page)
  await pass(page, 5)
  expect(await tones(page), 'silent until then').toBe(0)
  await cell(page, 27).click()
  await calm(page)
  await pass(page, 1)
  expect(await tones(page)).toBeGreaterThan(5)
  expect(await state(page)).toBe('running')

  await mute(page).click()
  await pass(page, 1)
  expect(await state(page)).toBe('suspended')
  const last = await tones(page)
  await page.keyboard.press('ArrowRight')
  await pass(page, 5)
  expect(await tones(page)).toBe(last)

  await reload(page)
  await expect(unmute(page)).toBeVisible()
  await cell(page, 27).click()
  await calm(page)
  await pass(page, 5)
  expect(await tones(page)).toBe(0)
  await page.keyboard.press('m')
  await expect(mute(page)).toBeVisible()
  await calm(page)
  await pass(page, 1)
  expect(await tones(page)).toBeGreaterThan(5)
})

test('effects are heard without music as well', async ({ page }) => {
  await openWithEars(page)
  await loadSave(page, almostSolved())
  await openMenu(page, 'Sound')
  await page.getByRole('slider', { name: 'Music' }).fill('0')
  await page.getByRole('button', { name: 'Close' }).click()
  await calm(page)
  // Whatever still sounds from before.
  await pass(page, 2)
  const before = await tones(page)
  await pass(page, 5)
  expect(await tones(page)).toBe(before)
  // However long the engine takes to answer, this is the player's own move.
  await page.evaluate(() => {
    const now = performance.now()
    performance.now = () => now
  })
  await cell(page, 63).click()
  await expect(cell(page, 63)).toHaveAccessibleName(/clear/)
  await calm(page)
  expect(await tones(page)).toBeGreaterThan(before + 3)

  await reload(page)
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
    // Until it follows.
    await pass(page, 8)
    const before = await tones(page)
    await pass(page, 4)
    expect(await tones(page), name).toBeGreaterThan(before + 8)
  }
})

test('music that is gone since a new release comes with that release', async ({ page }) => {
  const music = /assets\/band-.*\.js/
  await page.route(music, async (route) => {
    await release(page, () => page.unroute(music))
    await route.fulfill({ status: 404 })
  })
  await openWithEars(page)
  // The page asks for it, and starts again.
  await page.evaluate(() => void window.pass(1000))
  await expect(page.locator('script[src*="../assets/main-"]')).toBeAttached()
  await expect(cell(page, 27)).toBeVisible()
  await calm(page)
  await cell(page, 27).click()
  await calm(page)
  await pass(page, 1)
  expect(await tones(page)).toBeGreaterThan(5)
})

test('sound that got stuck goes on with the next touch', async ({ page }) => {
  await openWithEars(page)
  await cell(page, 27).click()
  await calm(page)
  await pass(page, 1)
  expect(await tones(page)).toBeGreaterThan(5)
  await page.evaluate(() => {
    const context = window.chip as AudioContext
    const suspend = context.suspend.bind(context)
    const stopped = context.currentTime
    const clock = Object.getOwnPropertyDescriptor(context, 'currentTime')!
    Object.defineProperty(context, 'currentTime', { get: () => stopped, configurable: true })
    context.suspend = () => {
      Object.defineProperty(context, 'currentTime', clock)
      return suspend()
    }
  })
  const clock = () => page.evaluate(() => window.chip!.currentTime)
  await pass(page, 1)
  await page.keyboard.press('ArrowRight')
  const stopped = await clock()
  await pass(page, 1)
  expect(await clock(), 'still stuck').toBe(stopped)
  await page.keyboard.press('ArrowRight')
  await pass(page, 1)
  expect(await clock()).toBeGreaterThan(stopped)
  expect(await state(page)).toBe('running')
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
  await calm(page)
  await pass(page, 1)
  expect(await state(page)).toBe('running')
  await look(page, true)
  await pass(page, 1)
  expect(await state(page)).toBe('suspended')
  await look(page, false)
  await pass(page, 1)
  expect(await state(page)).toBe('running')

  await openMenu(page, 'Sound')
  const background = page.getByRole('switch', { name: /^Music in the background/ })
  await expect(background).not.toBeChecked()
  await background.click()
  await expect(background).toBeChecked()
  await look(page, true)
  await pass(page, 5)
  const before = await tones(page)
  await pass(page, 5)
  expect(await tones(page)).toBeGreaterThan(before + 5)
  expect(await state(page)).toBe('running')
  await look(page, false)

  // Without music, there is nothing to stay for.
  await page.getByRole('slider', { name: 'Music' }).fill('0')
  await look(page, true)
  await pass(page, 1)
  expect(await state(page)).toBe('suspended')

  await reload(page)
  await openMenu(page, 'Sound')
  await expect(background).toBeChecked()
})

test.describe('with a real loudspeaker', () => {
  test.use({ held: false })

  test('music plays until it is switched off', async ({ page }) => {
    test.skip(test.info().project.name === 'firefox', 'it needs a sound card')
    await openWithEars(page)
    await cell(page, 27).click()
    await expect.poll(() => tones(page)).toBeGreaterThan(5)
    const clock = () => page.evaluate(() => window.chip!.currentTime)
    const before = await clock()
    await expect.poll(clock).toBeGreaterThan(before)
    expect(await state(page)).toBe('running')
    await mute(page).click()
    await expect.poll(() => state(page)).toBe('suspended')
  })
})
