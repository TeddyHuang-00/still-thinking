import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  busyGame,
  calm,
  cell,
  loadSave,
  open,
  openMenu,
  pack,
  pass,
  sample,
  still,
  tabsOf,
  test,
} from './helpers'

const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' })

test('the menu keeps its size and its place, whatever is shown', async ({ page, isMobile }) => {
  await open(page)
  await openMenu(page, 'Look')
  await still(page)
  const before = await menu(page).boundingBox()
  for (const tab of tabsOf(isMobile)) {
    await menu(page).getByRole('button', { name: tab }).click()
    await still(page)
    expect(await menu(page).boundingBox(), tab).toEqual(before)
  }
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(menu(page).getByRole('button', { name: 'About' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('the game can be shared without anything from other sites', async ({ page, baseURL }) => {
  const elsewhere: string[] = []
  page.on('request', (request) => {
    if (!/^(data|blob):/.test(request.url()) && !request.url().startsWith(baseURL!)) {
      elsewhere.push(request.url())
    }
  })
  await open(page)
  await loadSave(page, busyGame())
  await openMenu(page, 'About')
  const home = 'https://teddyhuang.is-a.dev/still-thinking/'
  const links = menu(page).getByRole('link', { name: /^Share on/ })
  await expect(links).toHaveCount(8)
  await still(page)
  for (const link of await links.all()) {
    const href = (await link.getAttribute('href'))!
    expect(href).toMatch(/^https:/)
    expect(decodeURIComponent(href)).toContain(home)
    // Some sites would show a plus as it is.
    expect(href).not.toMatch(/\+/)
    expect((await link.boundingBox())!.y).toBeCloseTo((await links.first().boundingBox())!.y, 0)
  }
  const reddit = await links.nth(1).getAttribute('href')
  expect(new URL(reddit!).searchParams.get('title')).toMatch(
    /^[\d,]+ wins and my AI is still thinking\./,
  )
  expect(elsewhere).toEqual([])
})

test('one win gets a singular share message', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  await expect(cell(page, 63)).toHaveAccessibleName(/clear/)
  await openMenu(page, 'About')
  await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeEnabled()
  const reddit = await menu(page)
    .getByRole('link', { name: /^Share on/ })
    .nth(1)
    .getAttribute('href')
  expect(new URL(reddit!).searchParams.get('title')).toBe('1 win and my AI is still thinking.')
})

test('a long Russian score leaves the gutter clear beside the share board', async ({ page }) => {
  const save = sample('-new')
  save.game.records.edition.solved[0] = 1_234_567_890
  save.game.records.edition.open = 98_765_123
  save.game.records.longest_streak = 123_456_789
  await open(page, '/ru/?theme=book', { save: pack(save) })
  await page.getByRole('button', { name: 'Меню', exact: true }).click()
  await page.getByRole('button', { name: 'Об игре', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Сохранить картинку' })).toBeEnabled()
  const link = page.getByRole('link', { name: 'Поделиться через Telegram' })
  expect(decodeURIComponent((await link.getAttribute('href'))!)).toContain('1,23\u00a0млрд побед')
  const gap = await page
    .getByRole('dialog')
    .locator('canvas[width="1200"]')
    .evaluate((canvas: HTMLCanvasElement) => {
      // The board starts at 702. The same 72 px of paper separates it from the type as at its right.
      const pixels = canvas.getContext('2d')!.getImageData(632, 40, 68, 540)
      return new Set(new Uint32Array(pixels.data.buffer)).size
    })
  expect(gap).toBe(1)
})

test('a share card is encoded once while agents keep playing', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (...args) {
      if (this.width === 1200 && this.height === 630)
        this.dataset.encodes = String(Number(this.dataset.encodes ?? 0) + 1)
      encode.call(this, ...args)
    }
  })
  await openMenu(page, 'About')
  await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeEnabled()
  const card = menu(page).locator('canvas[width="1200"]')
  await expect(card).toHaveAttribute('data-encodes', '1')
  for (let i = 0; i < 4; i++) await pass(page, 2)
  await still(page)
  expect(await card.getAttribute('data-encodes')).toBe('1')
})

for (const [theme, pattern, minimum] of [
  ['crt', 'CRT checkerboard', 55],
  ['novel', 'novel inlays', 24],
  ['stream', 'stream key gaps', 12],
] as const) {
  test(`the share picture keeps the ${pattern} on covered squares`, async ({ page }) => {
    await open(page, '/?theme=' + theme)
    await openMenu(page, 'About')
    await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeEnabled()
    // Count the edges across a row of unopened squares. They must not fuse into a solid fill.
    const changes = await menu(page)
      .locator('canvas[width="1200"]')
      .evaluate((canvas: HTMLCanvasElement) => {
        const { data } = canvas.getContext('2d')!.getImageData(740, 330, 350, 1)
        const row = new Uint32Array(data.buffer)
        return row.filter((value, i) => i > 0 && value !== row[i - 1]).length
      })
    expect(changes).toBeGreaterThan(minimum)
  })
}

test('the share picture keeps the sprouts on garden squares', async ({ page }) => {
  await open(page, '/?theme=garden')
  await openMenu(page, 'About')
  await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeEnabled()
  const sprouts = await menu(page)
    .locator('canvas[width="1200"]')
    .evaluate((canvas: HTMLCanvasElement) => {
      const colour = getComputedStyle(canvas).getPropertyValue('--sprout').trim()
      const ref = document.createElement('canvas').getContext('2d')!
      ref.fillStyle = colour
      ref.fillRect(0, 0, 1, 1)
      const pixel = new Uint32Array(ref.getImageData(0, 0, 1, 1).data.buffer)[0]
      const { data } = canvas.getContext('2d')!.getImageData(715, 115, 400, 400)
      return new Uint32Array(data.buffer).filter((value) => value === pixel).length
    })
  expect(sprouts).toBeGreaterThan(64)
})

test('sharing a loss distinguishes mistaken flags from correct flags', async ({ page }) => {
  await open(page, '/', { save: almostSolved() })
  await cell(page, 0).click({ button: 'right' })
  await cell(page, 63).click({ button: 'right' })
  await cell(page, 2).click()
  await expect(cell(page, 63)).toHaveAccessibleName(/flagged by mistake/)
  await openMenu(page, 'About')
  await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeEnabled()
  const different = await menu(page)
    .locator('canvas[width="1200"]')
    .evaluate((canvas: HTMLCanvasElement) => {
      // The first and last flags are seven 51px squares apart on this 8×8 Printout.
      const pen = canvas.getContext('2d')!
      const flag = (at: number) => pen.getImageData(720 + at * 51, 120 + at * 51, 30, 30).data
      const [right, wrong] = [flag(0), flag(7)]
      return right.some((value, i) => value !== wrong[i])
    })
  expect(different).toBe(true)
})

test('missing board art leaves working share links', async ({ page }) => {
  const art = /\/assets\/miniatures-[^/]+\.js$/
  await page.route(art, () => {})
  const waiting = page.waitForRequest(art)
  await open(page)
  await openMenu(page, 'About')
  await waiting
  const save = menu(page).getByRole('button', { name: 'Save picture' })
  await expect(save).toBeDisabled()
  await expect(menu(page).getByRole('button', { name: 'Copy link' })).toBeEnabled()
  // Advance the clock without waiting for the deliberately stalled request.
  await page.evaluate(() => window.pass(16_000))
  await expect(save).toBeHidden()
  await expect(menu(page).getByRole('link', { name: /^Share on/ })).toHaveCount(8)
})

test('a stalled font cannot block a share card', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    // WebKit can recreate the wrapper returned by document.fonts between actions.
    const load = FontFaceSet.prototype.load
    FontFaceSet.prototype.load = function (font, sample) {
      if (!font.startsWith('900 90px')) return load.call(this, font, sample)
      document.body.dataset.waitingForCard = 'true'
      return new Promise<FontFace[]>(() => {})
    }
  })
  await openMenu(page, 'About')
  await expect(page.locator('body')).toHaveAttribute('data-waiting-for-card', 'true')
  await pass(page, 2)
  await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeEnabled()
})

test('copying a link still works if the browser cannot make a picture', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      if (this.width === 1200 && this.height === 630) return callback(null)
      encode.call(this, callback, ...args)
    }
  })
  await openMenu(page, 'About')
  await expect(menu(page).getByRole('button', { name: 'Copy link' })).toBeEnabled()
  await expect(menu(page).getByRole('button', { name: 'Save picture' })).toBeHidden()
  await expect(menu(page).getByRole('link', { name: /^Share on/ })).toHaveCount(8)
})

test('there is a picture to keep', async ({ page }) => {
  await open(page)
  await openMenu(page, 'About')
  await expect(menu(page).getByRole('img', { name: 'A picture with your numbers' })).toBeVisible()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Save picture' }).click(),
  ])
  expect(file.suggestedFilename()).toBe('still-thinking.png')
  const picture = readFileSync(await file.path())
  expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1200, 630])
  // An empty one would be much smaller.
  expect(picture.length).toBeGreaterThan(10_000)
})

test('devices that can share get the picture as well', async ({ page }) => {
  await page.addInitScript(() => {
    const shared: unknown[] = []
    Object.assign(window, { shared })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files, ...others }: ShareData) => {
        shared.push({ ...others, files: files?.map(({ type }) => type) })
        throw new DOMException('The sheet was closed', 'AbortError')
      },
    })
  })
  await open(page)
  await openMenu(page, 'About')
  await expect(page.getByRole('button', { name: 'Save picture' })).toBeEnabled()
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const shared = () => page.evaluate(() => (window as unknown as { shared: unknown[] }).shared)
  await expect.poll(shared).toHaveLength(1)
  await calm(page)
  expect(await shared()).toEqual([
    {
      text: 'Something to play while your AI is still thinking.',
      url: 'https://teddyhuang.is-a.dev/still-thinking/',
      files: ['image/png'],
    },
  ])
})

test('players in China find their own places', async ({ page }) => {
  await open(page, '/zh/')
  await page.getByRole('button', { name: '菜单', exact: true }).click()
  await page.getByRole('button', { name: '关于', exact: true }).click()
  await expect(page.getByRole('link', { name: '分享到微博' })).toBeVisible()
  await expect(page.getByText('用微信扫一扫')).toBeHidden()
  await page.getByRole('button', { name: '分享到微信' }).click()
  await expect(page.getByText('用微信扫一扫')).toBeVisible()
})

test('the command line opens parts of the menu', async ({ page }) => {
  await open(page, '/?theme=terminal')
  const line = page.getByRole('textbox', { name: 'Command line' })
  for (const [command, tab] of [
    ['menu sound', 'Sound'],
    ['save', 'Save'],
    ['share', 'About'],
  ]) {
    await line.fill(command!)
    await line.press('Enter')
    await expect(menu(page).getByRole('button', { name: tab, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.keyboard.press('Escape')
    await expect(menu(page)).toBeHidden()
  }
})
