import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  busyGame,
  calm,
  cell,
  go,
  lateGames,
  loadSave,
  open,
  openMenu,
  pass,
  plainSnake,
  still,
  stock,
  test,
  upgrade,
} from './helpers'

// Holding is a matter of time.
test.use({ least: 300 })

test('a tap on the first Japanese upgrade link reaches the shop above the terminal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await open(page, '/ja/?theme=terminal', { save: almostSolved() })
  await cell(page, 63).tap()
  const link = page.locator('.suggestion button')
  await expect(link).toBeVisible()
  await still(page)
  await link.tap()
  await expect(upgrade(page, 'minesYield')).toBeFocused()
  await expect(stock(page, 'ore')).toHaveText('216')
})

test('long French touch instructions stay inside the Hanoi lesson', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page, '/fr/?theme=terminal', { save: busyGame() })
  await go(page, 'Hanoï')
  await page.getByRole('button', { name: 'Comment jouer' }).tap()
  const cards = page.getByRole('dialog', { name: 'Hanoï' })
  await expect(cards.locator('kbd:visible').first()).toContainText('Toucher')
  await still(page)
  expect(await cards.evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBe(0)
})

type Kind = 'touchStart' | 'touchMove' | 'touchEnd'

/** A finger that says when it did what, so many seconds after it began. */
async function finger(page: Page) {
  const session = await page.context().newCDPSession(page)
  const begin = Date.now() / 1000
  return (type: Kind, touchPoints: { x: number; y: number }[], after = 0) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints, timestamp: begin + after })
}

async function middle(page: Page, index: number) {
  await still(page)
  const box = (await cell(page, index).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function hold(page: Page, index: number, moveBy = 0) {
  const point = await middle(page, index)
  const send = await finger(page)
  await send('touchStart', [point])
  if (moveBy) await send('touchMove', [{ x: point.x, y: point.y + moveBy }])
  await pass(page, 0.6)
  await send('touchEnd', [], 0.6)
  await calm(page)
}

test('tapping digs and holding flags', async ({ page }) => {
  await open(page)
  await hold(page, 0)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
  await cell(page, 0).tap()
  await calm(page)
  await expect(cell(page, 0), 'a flag protects against taps').toHaveAccessibleName(/flagged/)
  await cell(page, 36).tap()
  await expect(cell(page, 36)).toHaveAccessibleName(/clear/)
})

test('holding works even if the page is too busy to notice in time', async ({ page }) => {
  await open(page)
  const point = await middle(page, 0)
  const send = await finger(page)
  await send('touchStart', [point])
  await send('touchEnd', [], 0.4)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
  // The timer that was due by then has nothing to do any more.
  await pass(page, 1)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
})

for (const interruption of ['new board', 'blur']) {
  test(`an interrupted hold cannot play after ${interruption}`, async ({ page }) => {
    await open(page)
    const square = cell(page, 0)
    await square.dispatchEvent('pointerdown', {
      pointerType: 'touch',
      isPrimary: true,
      pointerId: 31,
    })
    if (interruption === 'new board') await page.keyboard.press('n')
    else await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await pass(page, 0.6)
    await expect(square).toHaveAccessibleName(/covered/)
    await square.dispatchEvent('pointerup', {
      pointerType: 'touch',
      isPrimary: true,
      pointerId: 31,
    })
    await square.dispatchEvent('click', { detail: 1 })
    await calm(page)
    await expect(square).toHaveAccessibleName(/covered/)
    await square.tap()
    await expect(square).not.toHaveAccessibleName(/covered/)
  })
}

test('a physical keyboard reveals Keys on a touch screen', async ({ page }) => {
  await open(page)
  await openMenu(page, 'Look')
  const menu = page.getByRole('group', { name: 'Menu' })
  const keys = menu.getByRole('button', { name: 'Keys' })
  await expect(keys).toHaveCount(0)
  await page.keyboard.press('Tab')
  await keys.tap()
  await page.getByRole('button', { name: 'Vim', exact: true }).tap()
  await expect(page.locator('[data-binding="alt.left"]')).toHaveText('H')
})

test('a keyboard still works right after holding', async ({ page }) => {
  await open(page)
  await hold(page, 0)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
  await cell(page, 36).press('Enter')
  await expect(cell(page, 36)).toHaveAccessibleName(/clear/)
})

test('the flag tool swaps what tapping and holding do', async ({ page }) => {
  await open(page)
  await page.getByText('Flag', { exact: true }).tap()
  await cell(page, 5).tap()
  await expect(cell(page, 5)).toHaveAccessibleName(/flagged/)
  await hold(page, 36)
  await expect(cell(page, 36)).toHaveAccessibleName(/clear/)
})

test('some browsers send a click after holding, which does nothing more', async ({ page }) => {
  await open(page)
  await hold(page, 0)
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
  await hold(page, 0)
  await cell(page, 0).dispatchEvent('click', { detail: 1 })
  await calm(page)
  await expect(cell(page, 0)).toHaveAccessibleName(/covered/)
  await cell(page, 0).tap()
  await calm(page)
  await expect(cell(page, 0), 'the next tap is a tap again').not.toHaveAccessibleName(/covered/)
})

test('dragging to scroll does not flag', async ({ page }) => {
  await open(page)
  await hold(page, 28, -60)
  await expect(cell(page, 28)).toHaveAccessibleName(/covered/)
})

test('dragging does not flag when there is nothing to scroll', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 1600 })
  await open(page)
  await hold(page, 28, -60)
  await expect(cell(page, 28)).toHaveAccessibleName(/covered/)
})

/** Drags a finger from the middle of something. */
async function swipe(page: Page, selector: string, ways: (readonly [number, number])[]) {
  await still(page)
  const box = (await page.locator(selector).boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  const send = await finger(page)
  for (const [dx, dy] of ways) {
    await send('touchStart', [{ x, y }])
    for (const part of [0.3, 0.6, 1]) {
      await send('touchMove', [{ x: x + dx * part, y: y + dy * part }])
    }
    await send('touchEnd', [])
  }
  await calm(page)
}

test('a snake can be steered by swiping, stopped with a tap and turned with buttons', async ({
  page,
}) => {
  await open(page)
  await loadSave(page, busyGame({ owned: plainSnake }))
  await go(page, 'Snake')
  await page.getByRole('button', { name: 'New run' }).tap()
  await page.getByRole('button', { name: 'Discard it' }).tap()
  // The button may be further down than the court.
  await page.evaluate(() => scrollTo(0, 0))
  const head = async () => Number(await page.locator('[data-head]').getAttribute('data-head'))
  await expect.poll(head).toBe(45)
  await swipe(page, '.court', [[0, 40]])
  await pass(page, 0.5)
  expect(await head()).toBeGreaterThanOrEqual(55)
  await page.locator('.court').tap()
  await expect(page.getByText('Paused. Steer into a free square to resume.')).toBeVisible()
  const stopped = await head()
  await pass(page, 2)
  expect(await head()).toBe(stopped)
  await page.getByRole('button', { name: 'Turn left' }).tap()
  await pass(page, 0.5)
  expect(await head()).toBeLessThan(stopped)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('swiping slides 2048 tiles without scrolling the page', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, '2048')
  const rows = () => page.locator('[data-row]').allTextContents()
  const before = await rows()
  // One of these is always possible.
  await swipe(page, '.grid', [
    [0, -90],
    [90, 0],
  ])
  await expect.poll(rows).not.toEqual(before)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('discs and cells take a tap each', async ({ page }) => {
  await open(page)
  const nothing = '.'.repeat(18 * 18)
  const discs = `${'.'.repeat(14)}ox....xo${'.'.repeat(14)}`
  await loadSave(
    page,
    lateGames({
      reversi: { board: { discs, width: 6, turn: 'you', latest: null, passed: false } },
      life: { seeds: nothing, origin: nothing, run: null },
    }),
  )
  await go(page, 'Reversi')
  await cell(page, 13).tap()
  await expect(cell(page, 14)).toHaveAccessibleName('Row 3, column 3, your disc')
  await go(page, 'Life')
  await page.getByRole('radio', { name: 'Hanoi' }).tap()
  await cell(page, 8 * 18 + 8).tap()
  await expect(cell(page, 8 * 18 + 8)).toHaveAccessibleName(/a cell of Hanoi/)
  await page.getByRole('button', { name: 'Let them live' }).tap()
  await expect(page.getByRole('status').first()).toHaveText('Step 0 of 100, 1 alive')
})

test('holding crosses out a square of a picture', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ owned: { nonogramCrew: 0 } }))
  await go(page, 'Nonogram')
  // Minesweeper has a cell 6 as well.
  await expect(page.getByRole('grid', { name: /^Nonogram/ })).toBeVisible()
  await hold(page, 6)
  await expect(cell(page, 6)).toHaveAccessibleName(/crossed out by you/)
  await cell(page, 6).tap()
  await calm(page)
  await cell(page, 7).tap()
  await expect(cell(page, 7)).not.toHaveAccessibleName(/open/)
  await expect(cell(page, 6), 'a cross protects against taps').toHaveAccessibleName(/crossed out/)
})

for (const theme of ['terminal', 'crt', 'editor']) {
  test(`suggested words can be tapped, ${theme}`, async ({ page }) => {
    await open(page, `/?theme=${theme}`)
    await loadSave(page, busyGame())
    const line = page.getByRole('textbox', { name: 'Command line' })
    await page.getByRole('button', { name: 'help', exact: true }).tap()
    await expect(page.getByRole('log')).toContainText('help')
    await line.fill('cd hanoi')
    await line.press('Enter')
    await expect(page.getByRole('heading', { name: /^Hanoi/ })).toBeVisible()
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(wide).toBeLessThanOrEqual(0)
  })
}

test('fingers can enter the old code', async ({ page }) => {
  await open(page)
  const { width, height } = page.viewportSize()!
  const [x, y] = [width / 2, height - 200]
  const send = await finger(page)
  const swipes = [
    [0, -1],
    [0, -1],
    [0, 1],
    [0, 1],
    [-1, 0],
    [1, 0],
    [-1, 0],
    [1, 0],
    [0, 0],
    [0, 0],
  ]
  for (const [across, down] of swipes) {
    await send('touchStart', [{ x, y }])
    for (const part of [30, 60, 90]) {
      if (across || down) await send('touchMove', [{ x: x + across! * part, y: y + down! * part }])
    }
    await send('touchEnd', [])
  }
  await expect(page.locator('.note strong', { hasText: 'Up, up, down, down' })).toBeVisible()
})

test('phones whose silent mode mutes the game say so', async ({ page }) => {
  const note = page.getByText('Silent mode mutes the game as well.')
  await open(page)
  await openMenu(page, 'Sound')
  await expect(page.getByRole('slider', { name: 'Music' })).toBeVisible()
  await expect(note).toBeHidden()
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } }),
  )
  await open(page)
  await openMenu(page, 'Sound')
  await expect(note).toBeVisible()
})
