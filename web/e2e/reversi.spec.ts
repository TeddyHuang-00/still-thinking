import { expect, type Page } from '@playwright/test'
import {
  calm,
  cell,
  faults,
  go,
  lateGames,
  loadSave,
  open,
  pass,
  passUntil,
  reload,
  still,
  test,
  upgrade,
} from './helpers'

const suggestion = (page: Page) => page.getByRole('gridcell', { name: /, as this version would$/ })
const status = (page: Page) => page.getByRole('status').first()
const opponent = (page: Page) => page.getByRole('region', { name: 'Opponent' })
const score = (page: Page) => page.getByRole('img', { name: /disc is yours|discs are yours/ })

const units: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }

/** What there is to win, in the order of the games. */
const amounts = async (page: Page) =>
  (await opponent(page).getByRole('definition').allInnerTexts()).map((amount) => {
    const [, number, unit] = /^\+([\d.,]+)(\w?)$/.exec(amount)!
    return Number(number!.replaceAll(',', '')) * (units[unit!] ?? 1)
  })

const START = `
  ......
  ......
  ..ox..
  ..xo..
  ......
  ......`

/** One move away from a win. */
const LAST = `
  xxxxxx
  xxxxxx
  oooooo
  xxxxxx
  xxxxxx
  xxxxo.`

/** Nothing has been bought for it yet. */
const bare = {
  reversiHint: 0,
  reversiUndo: 0,
  reversiBoard: 0,
  reversiCorner: 0,
  reversiHelper: 0,
}

/** Opens a board, on which it is the player's turn. */
async function openBoard(
  page: Page,
  board = START,
  desk: object = {},
  tools: Record<string, number> = {},
  path?: string,
) {
  await open(page, path)
  const discs = board.replaceAll(/\s/g, '')
  const width = Math.sqrt(discs.length)
  const reversi = { board: { discs, width, turn: 'you', latest: null, passed: false }, ...desk }
  await loadSave(page, lateGames({ reversi }, { ...bare, ...tools }))
  await go(page, 'Reversi')
  await expect(status(page)).toHaveText('Your move')
}

test('whatever is between two of your discs turns over', async ({ page }) => {
  await openBoard(page)
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, turns over 1 disc')
  await expect(cell(page, 14)).toHaveAccessibleName('Row 3, column 3, their disc')
  // Nothing would turn over there.
  await cell(page, 0).click({ force: true })
  await expect(status(page)).toHaveText('Your move')
  await cell(page, 13).click()
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, your disc')
  await expect(cell(page, 14)).toHaveAccessibleName('Row 3, column 3, your disc')
  await expect(status(page)).toHaveText('Version 1 is still thinking')
  await expect(score(page)).toHaveAccessibleName('4 discs are yours, 1 is theirs')
  await pass(page, 2)
  await expect(status(page)).toHaveText('Your move')
  await expect(score(page)).toHaveAccessibleName('3 discs are yours, 3 are theirs')
})

test('both sides mark their last move with a square on the CRT', async ({ page }) => {
  await openBoard(page, START, {}, {}, '/?theme=crt')
  const marker = (side: string) =>
    page.locator(`.disc.${side}.latest`).evaluate((disc) => {
      const style = getComputedStyle(disc, '::after')
      return { radius: style.borderRadius, colour: style.backgroundColor }
    })
  await cell(page, 13).click()
  const yours = await marker('you')
  await pass(page, 2)
  const theirs = await marker('them')
  expect(yours.radius).toBe('0px')
  expect(theirs.radius).toBe('0px')
  expect(yours.colour).not.toBe(theirs.colour)
})

for (const theme of ['book', 'crt', 'research']) {
  test(`a hint after the reply lets both flips finish in ${theme}`, async ({ page }) => {
    await openBoard(page, START, {}, { reversiHint: 1 }, `/?theme=${theme}`)
    // Hold the CSS timeline still while the engine plays and sends the next hint.
    await page.addStyleTag({
      content: '.reversi .turned { animation-play-state: paused !important }',
    })
    const face = (selector: string, time?: number) =>
      page
        .locator(selector)
        .first()
        .evaluate((disc, time) => {
          if (time !== undefined) {
            for (const animation of disc.getAnimations()) animation.currentTime = time
          }
          const { backgroundColor, maskImage, borderRadius } = getComputedStyle(disc)
          return { backgroundColor, maskImage, radius: parseFloat(borderRadius) }
        }, time)
    const yours = await face('.disc.you')
    const theirs = await face('.disc.them')
    const check = async (side: string, from: typeof yours, to: typeof yours) => {
      const selector = `.disc.turned.${side}`
      const disc = page.locator(selector)
      await expect(disc).toHaveCount(1)
      const timing = await disc.evaluate((element) =>
        element.getAnimations().map((animation) => {
          const { delay, duration } = animation.effect!.getComputedTiming()
          return [delay, duration]
        }),
      )
      expect(timing).toContainEqual([55, 280])
      expect(await face(selector, 100)).toEqual(from)
      expect(await face(selector, 280)).toEqual(to)
    }

    await cell(page, 13).click()
    await check('you', theirs, yours)
    await pass(page, 2)
    await expect(suggestion(page)).toHaveCount(1)
    await expect(suggestion(page)).toBeEnabled()
    const ring = await suggestion(page).evaluate((cell) => {
      const marker = getComputedStyle(cell, '::before')
      return {
        wide: parseFloat(marker.width) > cell.clientWidth / 2,
        visible: parseFloat(marker.opacity) > 0 && marker.content !== 'none',
        dashed: marker.borderStyle === 'dashed' || marker.maskImage !== 'none',
      }
    })
    expect(ring).toEqual({ wide: true, visible: true, dashed: true })
    await check('them', yours, theirs)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('.disc.them.turned')).toHaveCSS('animation-name', 'none')
  })
}

test('a win brings home every disc on the board', async ({ page }) => {
  await openBoard(page, LAST, { won: 2, played: 2 })
  await expect(opponent(page)).toContainText('Won 2 of 2')
  const worth = await amounts(page)
  expect(worth.length).toBeGreaterThan(4)
  await cell(page, 35).click()
  await expect(status(page)).toHaveText('30 to 6. You win!')
  await expect(opponent(page)).toContainText('Won 3 of 3')
  // 36 seconds of the version before, although 6 discs are still theirs.
  const times = async () => (await amounts(page)).map((all, at) => Math.round(all / worth[at]!))
  await expect.poll(times).toEqual(worth.map(() => 36))
  await page.getByRole('button', { name: 'Next board' }).click()
  await expect(page.getByRole('heading', { name: 'Arena #4' })).toBeVisible()
  await expect(page.locator('[data-cell]')).toHaveCount(36)
  // Who goes first changes from board to board.
  await expect(status(page)).toHaveText('Version 1 is still thinking')
})

test('the Editor centres a Reversi win on its own board', async ({ page }) => {
  await openBoard(page, LAST, {}, {}, '/?theme=editor')
  await cell(page, 35).click()
  await expect(status(page)).toHaveText('30 to 6. You win!')
  const centre = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const { left, width } = element.getBoundingClientRect()
      return left + width / 2
    })
  await expect(page.locator('.reversi .stamp')).toBeVisible()
  for (const width of [1800, 1220, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    await still(page)
    expect(await centre('.reversi .stamp')).toBeCloseTo(await centre('.reversi .grid'), 0)
  }
})

test('who can’t move is left out', async ({ page }) => {
  const corners = `
    xo....
    ......
    ......
    ......
    ......
    xo....`
  await openBoard(page, corners)
  const worth = await amounts(page)
  await expect(opponent(page)).toContainText('even empty squares')
  await cell(page, 2).click()
  await pass(page, 2)
  await expect(status(page)).toHaveText('Version 1 can’t move. Your move again.')
  await cell(page, 32).click()
  await expect(status(page)).toHaveText('6 to 0. You win!')
  // All 36 squares pay out despite the 30 empty ones.
  const paid = await amounts(page)
  expect(paid.map((all, at) => Math.round(all / worth[at]!))).toEqual(worth.map(() => 36))
})

test('a larger board and a corner have to be bought', async ({ page }) => {
  const discs = LAST.replaceAll(/\s/g, '')
  const board = { discs, width: 6, turn: 'you', latest: 0, passed: false }
  await openBoard(page, LAST, { board }, { reversiHint: 1, reversiUndo: 1 })
  await upgrade(page, 'reversiBoard').click()
  await upgrade(page, 'reversiCorner').click()
  // What somebody has begun stays as it is.
  await expect(page.locator('[data-cell]')).toHaveCount(36)
  await cell(page, 35).click()
  await page.getByRole('button', { name: 'Next board' }).click()
  await expect(page.locator('[data-cell]')).toHaveCount(64)
  await expect(score(page)).toHaveAccessibleName('3 discs are yours, 2 are theirs')
})

test('a move is taken back together with the answer', async ({ page }) => {
  await openBoard(page, START, {}, { reversiHint: 1, reversiUndo: 1 })
  const undo = page.getByRole('button', { name: /^Undo \(\d\)$/ })
  await expect(undo).toBeDisabled()
  await cell(page, 13).click()
  await pass(page, 2)
  await expect(score(page)).toHaveAccessibleName('3 discs are yours, 3 are theirs')
  await undo.click()
  await expect(score(page)).toHaveAccessibleName('2 discs are yours, 2 are theirs')
  await expect(status(page)).toHaveText('Your move')
  // Once is all that has been paid for.
  await cell(page, 13).click()
  await pass(page, 2)
  await expect(status(page)).toHaveText('Your move')
  await expect(undo).toBeDisabled()
})

test('a second opinion is about a move that is possible', async ({ page }) => {
  await openBoard(page)
  const hinted = suggestion(page)
  await expect(hinted).toHaveCount(0)
  await upgrade(page, 'reversiHint').click()
  await pass(page, 1)
  await expect(hinted).toHaveCount(1)
  await expect(hinted).toHaveAccessibleName(/turns over/)
  await hinted.click()
  await expect(hinted).toHaveCount(0)
})

test('buying Autoplay keeps the hint and reloading preserves the remaining pause', async ({
  page,
}) => {
  await openBoard(page, START, { alone: true, wait: 5 }, { reversiHint: 1 })
  await pass(page, 1)
  const hint = suggestion(page)
  const initial = (await hint.getAttribute('data-cell'))!
  await upgrade(page, 'reversiHelper').click()
  await expect(page.getByRole('switch', { name: 'Version 2 plays' })).toBeChecked()
  await expect(hint).toHaveAttribute('data-cell', initial)
  await expect(page.locator('[data-tip="reversiHelper"]')).toContainText('Time away counts.')
  await hint.click()
  await expect(status(page)).toHaveText('Version 1 is still thinking')
  await pass(page, 10)
  await reload(page)
  await pass(page, 1)
  await expect(status(page)).toHaveText('Your move')
  const next = (await hint.getAttribute('data-cell'))!
  await pass(page, 48)
  await expect(hint).toHaveAttribute('data-cell', next)
  await pass(page, 1.2)
  await expect(status(page)).toHaveText('Version 2 plays version 1. Join in any time.')
  await expect(cell(page, Number(next))).toHaveAccessibleName(/your disc$/)
})

test('Autoplay keeps the suggestion on the board, even when returning to the game', async ({
  page,
}) => {
  await openBoard(page, START, { wait: 6 }, { reversiHint: 1, reversiHelper: 1 })
  await pass(page, 1)
  const hint = suggestion(page)
  await expect(hint).toBeEnabled()
  const initial = (await hint.getAttribute('data-cell'))!
  const autoplay = page.getByRole('switch', { name: 'Version 2 plays' })
  await autoplay.click()
  await expect(autoplay).toBeChecked()
  await expect(hint).toHaveAttribute('data-cell', initial)
  await go(page, 'Minesweeper')
  await go(page, 'Reversi')
  await expect(hint).toHaveAttribute('data-cell', initial)
  await pass(page, 5.2)
  await expect(cell(page, Number(initial))).toHaveAccessibleName(/your disc$/)
  await expect(hint).toHaveCount(0)
  await pass(page, 1)
  await expect(hint).toBeEnabled()
  await hint.click()
  await expect(hint).toHaveCount(0)
})

test('a manual move leaves a full minute to consider the next suggestion', async ({ page }) => {
  await openBoard(page, START, { wait: 5 }, { reversiHint: 1, reversiHelper: 1 })
  await page.getByRole('switch', { name: 'Version 2 plays' }).click()
  await cell(page, 13).click()
  await pass(page, 1)
  const hint = suggestion(page)
  await expect(hint).toBeEnabled()
  const square = (await hint.getAttribute('data-cell'))!
  await go(page, 'Minesweeper')
  await go(page, 'Reversi')
  await pass(page, 58)
  await expect(status(page)).toHaveText('Your move')
  await expect(hint).toHaveAttribute('data-cell', square)
  await expect(score(page)).toHaveAccessibleName('3 discs are yours, 3 are theirs')
  await pass(page, 1.2)
  await expect(cell(page, Number(square))).toHaveAccessibleName(/your disc$/)
  await expect(status(page)).toHaveText('Version 2 plays version 1. Join in any time.')
})

test('nobody else moves the player’s discs before that is paid for', async ({ page }) => {
  await openBoard(page, START, { alone: true })
  await expect(page.getByRole('switch')).toHaveCount(0)
  // Whoever may play alone begins after a minute.
  await pass(page, 90)
  await expect(score(page)).toHaveAccessibleName('2 discs are yours, 2 are theirs')
})

test('the version of today plays by itself, until somebody joins in', async ({ page }) => {
  await openBoard(page, START, {}, { reversiHint: 1, reversiHelper: 1 })
  await page.getByRole('switch', { name: 'Version 2 plays' }).click()
  await expect(status(page)).toHaveText('Version 2 plays version 1. Join in any time.')
  await passUntil(page, page.getByRole('heading', { name: 'Arena #3' }))
  await expect(opponent(page)).toContainText(/Won \d of 2/)
  await passUntil(page, page.getByRole('gridcell', { name: /turns over/ }))
  await page
    .getByRole('gridcell', { name: /turns over/ })
    .first()
    .click()
  await expect(status(page)).not.toHaveText('Version 2 plays version 1. Join in any time.')
})

test('everything works with keys', async ({ page }) => {
  await openBoard(page, `xo.... ...... ...... ...... ...... ......`)
  await cell(page, 0).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(cell(page, 2)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status(page)).toHaveText('3 to 0. You win!')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Arena #2' })).toBeVisible()
})

test('a disc can be typed', async ({ page }) => {
  const tools = { reversiHint: 1, reversiUndo: 2, reversiHelper: 1 }
  await openBoard(page, START, {}, tools, '/?theme=terminal')
  const type = async (line: string) => {
    const prompt = page.getByRole('textbox', { name: 'Command line' })
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
  }
  await type('put a1')
  await expect(status(page)).toHaveText('Your move')
  await type('put b3')
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, your disc')
  await type('undo')
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, turns over 1 disc')
  await type('autoplay on')
  await expect(page.getByRole('switch', { name: 'Version 2 plays' })).toBeChecked()
  await type('put b3')
  await pass(page, 3)
  await expect(status(page)).toHaveText('Your move')
  await expect(suggestion(page)).toBeEnabled()
})

test('everybody can play Reversi', async ({ page }) => {
  await openBoard(page, START, {}, { reversiHint: 1, reversiUndo: 1, reversiHelper: 1 })
  expect(await faults(page)).toEqual([])
})
