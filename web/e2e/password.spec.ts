import { expect, type Page } from '@playwright/test'
import {
  calm,
  faults,
  go,
  loadSave,
  locked,
  looks,
  open,
  pass,
  passUntil,
  sample,
  still,
  test,
  upgrade,
} from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const shelf = (page: Page) => page.getByRole('group', { name: 'Games', exact: true })
const slot = (page: Page, at: number) => page.locator(`[data-at="${at}"]`)
const guesses = (page: Page) =>
  page.getByRole('list', { name: 'Earlier guesses' }).getByRole('listitem')

/** Opens a lock, for somebody who has only bought these tools for it. */
async function openLock(
  page: Page,
  desk: Record<string, unknown> = {},
  tools: Record<string, number> = {},
  path?: string,
) {
  await open(page, path)
  await loadSave(page, locked(desk, tools))
  await go(page, 'Password')
  await expect(slot(page, 0)).toBeVisible()
}

/** What is in the slots, in order. */
const filled = (page: Page) =>
  page
    .locator('[data-at]')
    .evaluateAll((slots) => slots.map((one) => one.getAttribute('aria-label')!.split(': ')[1]))

test('every game in the slots has to win once', async ({ page }) => {
  await openLock(page)
  await expect(status(page)).toHaveText('Pick 3 different games, one for each slot')
  const attempt = page.getByRole('button', { name: 'Try it' })
  await expect(attempt).toBeDisabled()
  await shelf(page).getByRole('button', { name: 'Minesweeper' }).click()
  await shelf(page).getByRole('button', { name: 'Hanoi' }).click()
  await expect(attempt).toBeDisabled()
  await expect(status(page)).toHaveText('Pick one more game')
  await shelf(page).getByRole('button', { name: 'Arrows' }).click()
  await expect(status(page)).toHaveText('That might be it. Try it!')
  expect(await filled(page)).toEqual(['Minesweeper', 'Hanoi', 'Arrows'])
  await attempt.click()
  await expect(status(page)).toHaveText('3 wins to go. Open a board and help!')
  // What has been tried can't be changed any more.
  await expect(shelf(page).getByRole('button', { name: 'Snake' })).toBeDisabled()
  await expect(slot(page, 0)).toHaveAccessibleName('Minesweeper, no win yet. Open the board')
  await passUntil(page, guesses(page))
  await expect(guesses(page)).toHaveAccessibleName(
    'Minesweeper, Hanoi, Arrows: 1 in the right slot, 2 in the wrong one',
  )
  await expect(status(page)).toHaveText('1 in the right slot, 2 in the wrong one')
  // The same again would be a waste.
  await expect(attempt).toBeDisabled()
})

test('the right code opens the lock', async ({ page }) => {
  await openLock(page)
  await page.keyboard.press('1')
  await page.keyboard.press('4')
  await page.keyboard.press('2')
  expect(await filled(page)).toEqual(['Minesweeper', 'Arrows', 'Hanoi'])
  await page.keyboard.press('Enter')
  await expect(status(page)).toHaveText('3 wins to go. Open a board and help!')
  await passUntil(page, page.getByRole('heading', { name: 'Behind the lock' }))
  await expect(status(page)).toHaveText('Open after 1 guess. Pure skill!')
  // Something from each of its games.
  const prize = page.locator('div', { has: page.locator('> h3', { hasText: 'Behind the lock' }) })
  await expect(prize.getByRole('term')).toHaveText(['Sand', 'Chips', 'Signals'])
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Archive #2' })).toBeVisible()
  expect(new Set(await filled(page))).toEqual(new Set(['empty']))
  await expect(guesses(page)).toHaveCount(0)
})

test('keys and the mouse change what is in the slots', async ({ page }) => {
  await openLock(page)
  // As fast as somebody who knows what they want.
  await page.keyboard.type('123')
  expect(await filled(page)).toEqual(['Minesweeper', 'Hanoi', 'Snake'])
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('1')
  expect(await filled(page)).toEqual(['Snake', 'Hanoi', 'Minesweeper'])
  await slot(page, 1).click()
  await page.keyboard.press('Backspace')
  expect(await filled(page)).toEqual(['Snake', 'empty', 'Minesweeper'])
  await slot(page, 0).dragTo(slot(page, 1))
  await expect.poll(() => filled(page)).toEqual(['empty', 'Snake', 'Minesweeper'])
  await shelf(page).getByRole('button', { name: 'Arrows' }).dragTo(slot(page, 0))
  await expect.poll(() => filled(page)).toEqual(['Arrows', 'Snake', 'Minesweeper'])
  await slot(page, 2).dragTo(page.getByRole('heading', { level: 2 }).first())
  await expect.poll(() => filled(page)).toEqual(['Arrows', 'Snake', 'empty'])
})

test('dragging a game off the lock does not swallow the next keyboard pick', async ({ page }) => {
  await openLock(page, { slots: ['mines', 'tower', 'snake'] })
  await slot(page, 1).dragTo(page.getByRole('heading', { level: 2 }).first())
  await expect.poll(() => filled(page)).toEqual(['Minesweeper', 'empty', 'Snake'])
  await shelf(page).getByRole('button', { name: 'Arrows' }).press('Enter')
  await expect.poll(() => filled(page)).toEqual(['Minesweeper', 'Arrows', 'Snake'])
})

test('a drag interrupted by switching windows leaves the guess alone', async ({ page }) => {
  await openLock(page, { slots: ['mines', 'tower', 'snake'] })
  await slot(page, 1).hover()
  await page.mouse.down()
  await slot(page, 0).hover()
  await expect(page.locator('.carried')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  await expect(page.locator('.carried')).toHaveCount(0)
  await calm(page)
  expect(await filled(page)).toEqual(['Minesweeper', 'Hanoi', 'Snake'])
})

test('a slot leads to its game, and the game back to the lock', async ({ page }) => {
  await openLock(page, { slots: ['mines', 'tower', 'arrows'], won: [false, false, false] })
  await slot(page, 1).click()
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('Hanoi')
  await page.getByRole('button', { name: 'The password needs one win from here' }).click()
  await expect(status(page)).toHaveText('3 wins to go. Open a board and help!')
  await go(page, 'Snake')
  await page.getByRole('button', { name: 'The password needs nothing from here' }).click()
  await expect(slot(page, 0)).toBeVisible()
})

/** What the canvas in a slot shows, once it has been drawn. */
async function drawn(page: Page, at: number) {
  const canvas = slot(page, at).locator('canvas')
  const picture = () =>
    canvas.evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height)
      return data.some(Boolean) ? canvas.toDataURL() : ''
    })
  await expect.poll(picture).not.toBe('')
  await still(page)
  return picture()
}

test('a missing board preview leaves a recognizable game that still opens', async ({ page }) => {
  let missed = false
  await page.route(/\/assets\/miniature-[^/]+\.js$/, (route) => {
    missed = true
    return route.abort()
  })
  await openLock(page, { slots: ['mines', 'tower', 'snake'], won: [false, false, false] })
  await calm(page)
  expect(missed).toBe(true)
  const hanoi = slot(page, 1)
  await expect(hanoi.locator('.window svg')).toBeVisible()
  await expect(hanoi).toHaveAccessibleName('Hanoi, no win yet. Open the board')
  await hanoi.click()
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('Hanoi')
})

test('a slot shows the board that it opens, and not that of an agent', async ({ page }) => {
  const { crews, tower } = sample('-guests').game
  const [first, second, ...others] = crews.tower.bots
  /** With the disks of the player on these pegs, and with these agents. */
  const show = async (pegs: number[][], agents: unknown[]) => {
    const password = { slots: ['mines', 'tower', 'snake'], won: [false, false, false] }
    const desks = {
      tower: { ...tower, past: [], tower: { ...tower.tower, pegs } },
      crews: { ...crews, tower: { ...crews.tower, bots: agents } },
    }
    await loadSave(page, locked(password, {}, desks))
    await go(page, 'Password')
    return drawn(page, 1)
  }
  await open(page)
  const start = [[3, 2, 1], [], []]
  const before = await show(start, [first, second, ...others])
  expect(await show(start, [second, first, ...others])).toBe(before)
  expect(await show([[3, 2], [1], []], [first, second, ...others])).not.toBe(before)
  await slot(page, 1).click()
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('Hanoi')
})

test('a win by hand counts, and leaves nothing to open', async ({ page }) => {
  await openLock(page, { slots: ['mines', 'tower', 'snake'], won: [false, true, false] })
  await expect(slot(page, 1)).toHaveAccessibleName('Hanoi, won')
  await expect(slot(page, 1).locator('canvas')).toHaveCount(0)
  await expect(slot(page, 0).locator('canvas')).toBeVisible()
  await slot(page, 1).click({ force: true })
  await expect(status(page)).toHaveText('2 wins to go. Open a board and help!')
})

test('a game tells what the lock wants from it', async ({ page }) => {
  const desk = { choices: ['mines', 'merge', 'tower', 'snake'], code: ['merge', 'snake', 'mines'] }
  const guess = { slots: ['merge', 'snake', 'tower'], won: [false, false, true] }
  const { snake } = sample('-guests').game
  await open(page)
  await loadSave(page, locked({ ...desk, ...guess }, {}, { snake: { ...snake, bites: 63 } }))
  await go(page, '2048')
  await expect(page.getByRole('button', { name: /^The password/ })).toHaveText(
    'The password needs a tile of 16384 or more',
  )
  await go(page, 'Snake')
  await expect(page.getByRole('button', { name: /^The password/ })).toHaveText(
    'The password needs 12 more bites',
  )
  await go(page, 'Hanoi')
  await expect(page.getByRole('button', { name: /^The password/ })).toHaveText(
    'The password already has its win from here',
  )
})

test('nobody touches the lock before the player has paid for it', async ({ page }) => {
  await openLock(page, { alone: true })
  await expect(page.getByRole('switch')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Autofill' })).toHaveCount(0)
  await expect(page.getByText('codes left')).toHaveCount(0)
  // Whoever may do it alone begins after twelve seconds.
  await pass(page, 30)
  expect(await filled(page)).toEqual(['empty', 'empty', 'empty'])
  await expect(guesses(page)).toHaveCount(0)
})

test('notes strike out what can’t be right', async ({ page }) => {
  await openLock(page, {
    guesses: [{ games: ['tower', 'mines', 'snake'], right: 0, near: 2 }],
  })
  await expect(shelf(page).getByRole('button', { name: 'Hanoi', exact: true })).toBeVisible()
  await expect(upgrade(page, 'passwordNotes')).toContainText('signals')
  await upgrade(page, 'passwordNotes').click()
  // None of the three is where it was, and only two of them are in it.
  await expect(page.getByText('9 codes left')).toBeVisible()
  await slot(page, 0).click()
  const struck = shelf(page).getByRole('button', { name: 'Hanoi, not in slot 1' })
  await expect(struck).toBeVisible()
  // Who insists may try it all the same.
  await struck.click()
  expect(await filled(page)).toEqual(['Hanoi', 'empty', 'empty'])
})

test('a lock that nobody has touched is changed for a stronger one', async ({ page }) => {
  await openLock(page, {}, { passwordNotes: 1 })
  await expect(shelf(page).getByRole('button')).toHaveCount(4)
  await upgrade(page, 'passwordSizes').click()
  await expect(shelf(page).getByRole('button')).toHaveCount(6)
  await expect(page.locator('[data-at]')).toHaveCount(3)
  await upgrade(page, 'passwordSizes').click()
  await expect(page.locator('[data-at]')).toHaveCount(4)
  await expect(page.getByRole('heading', { name: 'Archive #1' })).toBeVisible()
})

test('upgrades keep even an unfinished first guess', async ({ page }) => {
  await openLock(page, {}, { passwordNotes: 1 })
  await page.keyboard.press('1')
  await expect(slot(page, 0)).toHaveAccessibleName('Slot 1: Minesweeper')
  await upgrade(page, 'passwordSizes').click()
  await calm(page)
  await expect(slot(page, 0)).toHaveAccessibleName('Slot 1: Minesweeper')
  await expect(shelf(page).getByRole('button')).toHaveCount(4)
})

test('a lock that somebody has begun stays as it is', async ({ page }) => {
  const guess = { games: ['mines', 'tower', 'snake'], right: 1, near: 1 }
  await openLock(page, { guesses: [guess] }, { passwordNotes: 1, passwordSizes: 1 })
  await upgrade(page, 'passwordSizes').click()
  await expect(upgrade(page, 'passwordSizes')).toContainText('4 slots, 8 games')
  await expect(page.locator('[data-at]')).toHaveCount(3)
  await expect(guesses(page)).toHaveCount(1)
})

test('what is filled in agrees with the lock and with the player', async ({ page }) => {
  const guess = { games: ['mines', 'tower', 'arrows'], right: 1, near: 2 }
  await openLock(page, { guesses: [guess] }, { passwordNotes: 1, passwordFill: 1 })
  // Three codes are left, and only one of them begins like this.
  await expect(page.getByText('3 codes left')).toBeVisible()
  await shelf(page).getByRole('button', { name: 'Minesweeper' }).click()
  await page.getByRole('main').getByText('Autofill', { exact: true }).click()
  await expect.poll(() => filled(page)).toEqual(['Minesweeper', 'Arrows', 'Hanoi'])
  await expect(status(page)).toHaveText('That might be it. Try it!')
})

test('what is on the sticky note stays where it is', async ({ page }) => {
  const desk = { sticky: 1, slots: [null, 'arrows', null] }
  await openLock(page, desk, { passwordNotes: 1, passwordSizes: 1, passwordSticky: 1 })
  await expect(slot(page, 1)).toHaveAccessibleName('Slot 2: Arrows, says the sticky note')
  await page.keyboard.type('12')
  const kept = ['Minesweeper', 'Arrows, says the sticky note', 'Hanoi']
  expect(await filled(page)).toEqual(kept)
  await shelf(page).getByRole('button', { name: 'Snake' }).dragTo(slot(page, 1))
  expect(await filled(page)).toEqual(kept)
  await shelf(page).getByRole('button', { name: 'Arrows' }).dragTo(slot(page, 0))
  expect(await filled(page)).toEqual(kept)
  // This takes away what was put there last.
  await slot(page, 1).click()
  await page.keyboard.press('Backspace')
  await expect(slot(page, 1)).toHaveAccessibleName('Slot 2: Arrows, says the sticky note')
})

test('a codebreaker cracks locks by itself', async ({ page }) => {
  await openLock(page, {}, { passwordNotes: 1, passwordFill: 1, passwordHelper: 1 })
  await page.getByRole('switch', { name: 'Codebreaker' }).click()
  await passUntil(page, page.getByRole('heading', { name: 'Archive #2' }))
})

test('a password can be typed', async ({ page }) => {
  await openLock(page, {}, { passwordNotes: 1, passwordFill: 1 }, '/?theme=terminal')
  const type = async (line: string) => {
    const prompt = page.getByRole('textbox', { name: 'Command line' })
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
  }
  await type('try hanoi arrows')
  await expect(page.getByText('It takes 3 different games.')).toBeVisible()
  await type('put 3 snake')
  expect(await filled(page)).toEqual(['empty', 'empty', 'Snake'])
  await type('fill')
  await expect(status(page)).toHaveText('That might be it. Try it!')
  await type('try hanoi arrows minesweeper')
  await expect(status(page)).toHaveText('3 wins to go. Open a board and help!')
  expect(await page.locator('[data-at]').count()).toBe(3)
})

for (const theme of looks)
  test(`games in slots, on the shelf and in guesses can be recognized, ${theme}`, async ({
    page,
  }) => {
    const desk = {
      choices: ['mines', 'merge', 'tower', 'snake', 'sudoku', 'pipes', 'nonogram', 'arrows'],
      code: ['mines', 'arrows', 'tower', 'snake', 'merge'],
      slots: ['mines', 'merge', 'nonogram', 'arrows', null],
      guesses: [{ games: ['arrows', 'mines', 'snake', 'tower', 'merge'], right: 1, near: 4 }],
    }
    await openLock(page, desk, { passwordNotes: 1, passwordSizes: 4 }, `/?theme=${theme}`)
    for (const width of [390, 1100]) {
      await page.setViewportSize({ width, height: 800 })
      await still(page)
      const cut = await page.locator('.lock').evaluate((lock) => {
        const names = [...lock.querySelectorAll('.sign .name, .games span')].filter((name) => {
          const letters = document.createRange()
          letters.selectNodeContents(name)
          const [box, all] = [name.getBoundingClientRect(), letters.getBoundingClientRect()]
          // Where a look has no room for names, it doesn't show them at all.
          return box.width > 0 && all.width > box.width + 0.05
        })
        const pictures = [...lock.querySelectorAll('.past .game svg')].filter((picture) => {
          const { overflow, borderTopLeftRadius } = getComputedStyle(picture)
          return overflow !== 'visible' && borderTopLeftRadius !== '0px'
        })
        return [...names.map(({ textContent }) => textContent), ...pictures.map(() => 'a picture')]
      })
      expect(cut, `at ${width}`).toEqual([])
    }
  })

for (const theme of looks)
  test(`every answer has room beside its guess, ${theme}`, async ({ page }) => {
    const games = ['mines', 'arrows', 'tower', 'snake', 'merge']
    const guess = { games: ['arrows', 'mines', 'snake', 'tower', 'merge'], right: 1, near: 4 }
    const desk = {
      choices: ['mines', 'merge', 'tower', 'snake', 'sudoku', 'pipes', 'nonogram', 'arrows'],
      code: games,
      slots: games.map(() => null),
      guesses: [guess],
    }
    await openLock(page, desk, { passwordNotes: 1, passwordSizes: 4 }, `/?theme=${theme}`)
    for (const width of [320, 390, 1100]) {
      await page.setViewportSize({ width, height: 800 })
      await still(page)
      const outside = await guesses(page).evaluate((row) => {
        const lock = row.closest('.lock')!.getBoundingClientRect()
        const last = [...row.querySelectorAll('.game')].at(-1)!.getBoundingClientRect()
        const marks = [...row.querySelectorAll('.answer i')].map((i) => i.getBoundingClientRect())
        return marks.map(({ left, right }) => left < last.right || right > lock.right)
      })
      expect(outside, `at ${width}`).toEqual(games.map(() => false))
    }
  })

test('everybody can use a lock', async ({ page }) => {
  await openLock(page, {
    guesses: [{ games: ['snake', 'mines', 'tower'], right: 1, near: 1 }],
    sticky: 1,
    slots: [null, 'arrows', null],
  })
  expect(await faults(page)).toEqual([])
})
