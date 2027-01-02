import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  faults,
  go,
  loadSave,
  open,
  pack,
  still,
  stock,
  test,
  unpack,
} from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const left = (page: Page) => page.locator('[data-arrow]:not([aria-hidden])').count()
const hook = (page: Page, at: number) => page.locator(`[data-hook="${at}"]`)

interface Written {
  event: string
  effect: string
  from?: string
  to?: string
}

async function openArrows(page: Page, owned: Record<string, number> = {}, hooks: Written[] = []) {
  await open(page)
  const save = unpack(busyGame({ stock: { signals: 0 }, owned: { arrowsCrew: 0, ...owned } }))
  save.game.hooks.slots = hooks.map((written) => ({
    hook: { from: 'arrows', to: 'mines', on: true, ...written },
    rest: 0,
  }))
  await loadSave(page, pack(save))
  await go(page, 'Arrows')
  await expect(page.getByRole('group', { name: 'Arrows, 5 by 5' })).toBeVisible()
  await still(page)
}

const arrow = (page: Page, clear: boolean) => {
  const all = page.getByRole('button', { name: /^Points/ })
  const free = page.getByRole('button', { name: /the way is clear/ })
  return (clear ? free : all.and(page.locator(':not(.free)'))).first()
}

/** Clicks on the head of an arrow, because the middle of one may belong to another. */
async function tap(page: Page, clear: boolean) {
  await page.evaluate(() => scrollTo(0, 0))
  const name = (await arrow(page, clear).getAttribute('aria-label'))!
  const [row, column] = name.match(/\d+/g)!.map(Number)
  const box = (await page.locator('[data-lattice]').boundingBox())!
  const side = box.width / 5
  await page.mouse.click(box.x + (column! - 0.5) * side, box.y + (row! - 0.5) * side)
}

/** Sends off one arrow after the other. */
async function clear(page: Page) {
  for (let arrows = await left(page); arrows > 0; arrows = await left(page)) {
    await tap(page, true)
    await calm(page)
    expect(await left(page)).toBeLessThan(arrows)
  }
}

async function openWithOverride(page: Page) {
  await openArrows(page, {
    arrowsTrace: 1,
    arrowsSizes: 1,
    arrowsFlush: 1,
    arrowsChain: 1,
    arrowsBuffer: 1,
    arrowsForce: 1,
  })
  await page.keyboard.press('n')
  await expect(page.getByRole('radio', { name: 'Override (1)' })).toBeEnabled()
}

test('Override earns its sticker only when it breaks through a blocked arrow', async ({ page }) => {
  await openWithOverride(page)
  const override = page.getByRole('radio', { name: 'Override (1)' })
  const stamp = page.locator('[data-feat="forcePush"]')
  await page.getByText('Override (1)', { exact: true }).click()
  await expect(override).toBeChecked()
  await tap(page, true)
  await expect(override).toBeEnabled()
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  await expect(stamp).toBeVisible()
  await expect(stamp).not.toHaveClass(/has/)
  await page.keyboard.press('Escape')
  await page.getByText('Override (1)', { exact: true }).click()
  await expect(override).toBeChecked()
  await tap(page, false)
  await expect(page.getByRole('radio', { name: 'Override (0)' })).toBeDisabled()
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  await expect(stamp).toHaveClass(/has/)
})

test('a fresh board puts Override away and shows the exhausted count', async ({ page }) => {
  await openWithOverride(page)
  const force = page.getByRole('radio', { name: 'Override (1)' })
  await expect(force).toBeEnabled()
  await page.keyboard.press('r')
  await expect(force).toBeChecked()
  await page.keyboard.press('n')
  await expect(page.getByRole('radio', { name: 'Send off' })).toBeChecked()
  await page.keyboard.press('r')
  await tap(page, false)
  await expect(page.getByRole('radio', { name: 'Override (0)' })).toBeDisabled()
})

test('Stack trace separates free arrows from blocked ones in Livestream', async ({ page }) => {
  await open(page, '/?theme=stream', { save: busyGame({ owned: { arrowsTrace: 1 } }) })
  await go(page, 'Arrows')
  await still(page)
  const paint = (clear: boolean) =>
    arrow(page, clear).evaluate((piece) => {
      const stroke = (selector: string) => getComputedStyle(piece.querySelector(selector)!).stroke
      return { rim: stroke('.shaft'), fill: stroke('.shaft.inside') }
    })
  const [free, blocked] = await Promise.all([paint(true), paint(false)])
  expect(free.rim).not.toBe(blocked.rim)
  expect(free.fill).not.toBe(blocked.fill)
  await expect(arrow(page, true).locator('.shaft.dots')).not.toHaveCSS('display', 'none')
  await expect(arrow(page, false).locator('.shaft.dots')).toHaveCSS('display', 'none')
  // A dot on every shaft cell, with none under the head.
  const pieces = await page.locator('[data-arrow]').evaluateAll((arrows) =>
    arrows.map((piece) => ({
      body: Number(piece.querySelector('.shaft')!.getAttribute('stroke-dasharray')!.split(' ')[0]),
      dots:
        piece.querySelector('.shaft.dots')!.getAttribute('stroke-dasharray')!.split(' ').length / 2,
    })),
  )
  for (const { body, dots } of pieces) expect(dots).toBe(body)
})

test('arrows leave if nothing is in their way', async ({ page }) => {
  await openArrows(page, { arrowsTrace: 1 })
  const arrows = await left(page)
  await expect(status(page)).toHaveText(`${arrows} arrows left`)
  await tap(page, false)
  await expect(status(page)).toHaveText('Something is in the way.')
  await calm(page)
  expect(await left(page)).toBe(arrows)
  await clear(page)
  await expect(status(page)).toContainText('All gone!')
  await expect(stock(page, 'signals')).not.toHaveText('0')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Control room #2' })).toBeVisible()
})

test('an arrow leaves as a whole, along its own way', async ({ page }) => {
  await openArrows(page, { arrowsTrace: 1 })
  await expect(arrow(page, true)).toBeVisible()
  // Whatever begins to fly stops halfway, or it would be gone before it is measured.
  await page.evaluate(() => {
    const { animate } = Element.prototype
    Element.prototype.animate = function (frames, options) {
      const flight = animate.call(this, frames, options)
      const lasts = Number(flight.effect!.getComputedTiming().duration)
      if (this.matches('[data-arrow]') && lasts > 0) {
        flight.pause()
        flight.currentTime = lasts / 2
      }
      return flight
    }
  })
  await tap(page, true)
  const flying = page.locator('[data-arrow][aria-hidden]')
  await expect(flying).toHaveCount(1)
  const { body, head } = await flying.evaluate((arrow) => {
    const [, up] = getComputedStyle(arrow.querySelector('.head')!).translate.split(' ')
    const { strokeDashoffset } = getComputedStyle(arrow.querySelector('.shaft')!)
    return { body: -parseFloat(strokeDashoffset), head: -parseFloat(up ?? '0') }
  })
  expect(head).toBeGreaterThan(0.5)
  expect(body).toBeCloseTo(head, 2)
})

test('a board can be cleared with the keyboard', async ({ page }) => {
  await openArrows(page, { arrowsTrace: 1 })
  const focused = page.locator('[data-arrow]:focus')
  const which = () => focused.getAttribute('data-arrow')
  await page.locator('[data-arrow][tabindex="0"]').focus()
  // Wherever that one is, there is another one in one of these directions.
  const met = new Set([await which()])
  for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
    await page.keyboard.press(key)
    met.add(await which())
  }
  expect(met.size).toBeGreaterThan(1)
  const arrows = await left(page)
  await arrow(page, true).focus()
  await page.keyboard.press('Enter')
  await calm(page)
  expect(await left(page)).toBeLessThan(arrows)
  // The next one takes over.
  await expect(page.locator('[data-arrow]:focus')).toHaveCount(1)
})

test('a hook is written with cards and works in another game', async ({ page }) => {
  await openArrows(page, { arrowsTrace: 1, hooks: 2, hookEffects: 1 })
  await page.getByRole('button', { name: 'Write a hook' }).click()
  await expect(hook(page, 1).getByRole('combobox', { name: 'What happens' })).toHaveValue('win')
  await hook(page, 1).getByRole('combobox', { name: 'What to do' }).selectOption('work')
  await hook(page, 1).getByRole('combobox', { name: 'Game' }).last().selectOption('2048')
  await expect(hook(page, 1)).toContainText('of work at once')
  expect(await faults(page)).toEqual([])
  await clear(page)
  await expect(hook(page, 1)).toContainText('rests for')

  await page.getByRole('switch', { name: 'Hook 1' }).click()
  await expect(hook(page, 1)).not.toContainText('rests for')
  await page.getByRole('button', { name: 'Remove hook 1' }).click()
  await expect(hook(page, 1)).toBeHidden()
})

test('hooks know which one comes next, and games that never end are not solved', async ({
  page,
}) => {
  const all = { arrowsTrace: 1, hooks: 5, hookEvents: 6, hookEffects: 5 }
  await openArrows(page, all, [
    { event: 'win', effect: 'surge' },
    { event: 'surge', effect: 'buy' },
  ])
  await expect(hook(page, 1)).toContainText('sets off hook 2')
  await hook(page, 1).getByRole('combobox', { name: 'Game' }).last().selectOption('Snake')
  await hook(page, 1).getByRole('combobox', { name: 'What to do' }).selectOption('solve')
  const games = hook(page, 1).getByRole('combobox', { name: 'Game' }).last()
  await expect(games).toHaveValue('mines')
  await expect(games.getByRole('option')).toHaveText([
    'Minesweeper',
    'Hanoi',
    'Sudoku',
    'Pipes',
    'Nonogram',
    'Arrows',
  ])
  // The same thing never sets off two hooks, so they trade places.
  await hook(page, 2).getByRole('combobox', { name: 'What happens' }).selectOption('win')
  await expect(hook(page, 1).getByRole('combobox', { name: 'What happens' })).toHaveValue('surge')
})
