import { expect, type Page } from '@playwright/test'
import { busyGame, calm, go, loadSave, open, pass, plainTower, still, test } from './helpers'

const peg = (page: Page, number: number) => page.locator(`[data-peg="${number - 1}"]`)

const names = (page: Page) =>
  page
    .locator('[data-peg]')
    .evaluateAll((pegs) => pegs.map((peg) => peg.getAttribute('aria-label')!))

/** Every tower starts and ends somewhere else, so this finds out where. */
async function way(page: Page) {
  const pegs = await names(page)
  const from = 1 + pegs.findIndex((name) => !name.includes('empty'))
  const to = 1 + pegs.findIndex((name) => name.includes('the goal'))
  // With a fourth peg, there are two of these.
  const spare = [1, 2, 3].find((number) => number !== from && number !== to)!
  return { from, to, spare }
}

async function openTower(page: Page, owned: Record<string, number> = plainTower) {
  await open(page)
  await loadSave(page, busyGame({ owned }))
  await go(page, 'Hanoi')
  await expect(peg(page, 1)).toBeVisible()
  const last = await names(page)
  await page.getByRole('button', { name: 'New tower' }).click()
  await expect.poll(() => names(page)).not.toEqual(last)
  await expect(page.getByRole('heading', { name: 'Fab #2' })).toBeVisible()
}

test('a partially moved tower asks before starting over', async ({ page }) => {
  await openTower(page)
  const { from, to } = await way(page)
  await page.keyboard.press(String(from))
  await page.keyboard.press(String(to))
  const moved = page.getByText('Moves 1 · Target 7')
  await expect(moved).toBeVisible()
  await page.keyboard.press('n')
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(moved).toBeVisible()
  await page.getByRole('button', { name: 'New tower' }).click()
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(page.getByText('Moves 0 · Target 7')).toBeVisible()
})

test('going past the target keeps the tower playable', async ({ page }) => {
  await openTower(page)
  const { from, spare } = await way(page)
  for (let i = 0; i < 8; i++) {
    await peg(page, i % 2 ? spare : from).click()
    await peg(page, i % 2 ? from : spare).click()
    await expect(page.getByText(`Moves ${i + 1} · Target 7`)).toBeVisible()
  }
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(page.getByRole('dialog')).toContainText('the last 100 moves')
})

test('a tower can be moved with the mouse', async ({ page }) => {
  await openTower(page)
  const { from, to, spare } = await way(page)
  for (const [lift, drop] of [
    [from, to],
    [from, spare],
    [to, spare],
    [from, to],
    [spare, from],
    [spare, to],
    [from, to],
  ] as const) {
    await peg(page, lift).click()
    await expect(peg(page, lift)).toHaveAttribute('aria-pressed', 'true')
    await peg(page, drop).click()
    await calm(page)
    await expect(peg(page, lift)).toHaveAttribute('aria-pressed', 'false')
  }
  await expect(page.getByText('Perfect: done in 7 moves')).toBeVisible()
  await expect(page.getByText('Stacked', { exact: true })).toBeVisible()
  await expect(page.getByText('2 solved')).toBeVisible()
})

test('a tower can be moved with number keys or by dragging', async ({ page }) => {
  await openTower(page)
  const { from, to, spare } = await way(page)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${spare}`)
  await expect(peg(page, spare)).toHaveAccessibleName(
    new RegExp(`^Peg ${spare}, disks 1 from the bottom`),
  )

  await peg(page, from).hover()
  await page.mouse.down()
  await peg(page, to).hover()
  await page.mouse.up()
  await expect(peg(page, to)).toHaveAccessibleName(
    new RegExp(`^Peg ${to}, the goal, disks 2 from the bottom`),
  )
  await expect(page.getByText('Moves 2 · Target 7')).toBeVisible()
})

test('a disk is never put on a smaller one', async ({ page }) => {
  await openTower(page)
  const { from, spare } = await way(page)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${spare}`)
  await expect(peg(page, spare)).toHaveAccessibleName(/disks 1 from the bottom/)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${spare}`)
  // That peg has a smaller disk, so that one is lifted instead.
  await expect(peg(page, spare)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Moves 1 · Target 7')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(peg(page, spare)).toHaveAttribute('aria-pressed', 'false')
})

test('each Hanoi guide arrow sits just beside its peg, clear of a lifted disk', async ({
  page,
}) => {
  await open(page, '/?theme=toybox', { save: busyGame() })
  await go(page, 'Hanoi')
  await page.getByRole('button', { name: 'New tower' }).click()
  const arrows = page.locator('[data-peg] .hint')
  await expect(arrows).toHaveCount(2)
  for (const width of [2176, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await still(page)
    for (const arrow of await arrows.all()) {
      const { offset, column } = await arrow.evaluate((arrow) => {
        const box = arrow.getBoundingClientRect()
        const peg = arrow.parentElement!.getBoundingClientRect()
        return {
          offset: box.left + box.width / 2 - (peg.left + peg.width / 2),
          column: peg.width,
        }
      })
      expect(offset).toBeGreaterThan(4)
      expect(offset).toBeLessThan(column / 5)
    }
    const lift = arrows.filter({ hasText: '↑' })
    await lift.click()
    await still(page)
    await expect(page.locator('.disk.up').first()).toBeVisible()
    const top = await page
      .locator('.disk.up')
      .evaluateAll((disks) => Math.min(...disks.map((disk) => disk.getBoundingClientRect().top)))
    const arrow = (await lift.boundingBox())!
    expect(top).toBeGreaterThan(arrow.y + arrow.height)
    await page.keyboard.press('Escape')
  }
})

test('a guide points at the best move, and moves can be taken back', async ({ page }) => {
  await openTower(page)
  const { from, to, spare } = await way(page)
  await expect(peg(page, from)).toHaveAccessibleName(/lift here next/)
  await expect(peg(page, to)).toHaveAccessibleName(/drop here next/)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${to}`)
  await expect(page.getByText('Moves 1 · Target 7')).toBeVisible()
  await expect(peg(page, spare)).toHaveAccessibleName(/drop here next/)
  await page.getByRole('button', { name: 'Undo', exact: true }).first().click()
  await expect(page.getByText('Moves 0 · Target 7')).toBeVisible()
})

test('a rule can be bent once', async ({ page }) => {
  await openTower(page, { towerGrip: 1, towerLoose: 1, towerDisks: 2 })
  await expect(page.getByText('1 force push')).toBeVisible()
  const { from, spare } = await way(page)
  // Disks 1 and 2 are a block now.
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${spare}`)
  await expect(peg(page, spare)).toHaveAccessibleName(/disks 2, 1 from the bottom/)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${spare}`)
  await expect(peg(page, spare)).toHaveAccessibleName(/disks 2, 1, 3 from the bottom/)
  await expect(page.getByText('1 force push')).toBeHidden()
})

test('a disk that moves by itself goes over the pegs, not through them', async ({ page }) => {
  await openTower(page)
  const { from, to } = await way(page)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${to}`)
  await expect(page.getByText('Moves 1 · Target 7')).toBeVisible()
  await still(page)
  // What moves right after the player's own move isn't by itself.
  await pass(page, 1)
  // Whatever begins to move stops at once, to be looked at on every part of its way.
  await page.evaluate(() => {
    const { animate } = Element.prototype
    Element.prototype.animate = function (...given) {
      const flight = animate.apply(this, given)
      if (this.matches('.disk')) flight.pause()
      return flight
    }
  })
  await page.keyboard.press('u')
  await expect(page.getByText('Moves 0 · Target 7')).toBeVisible()
  await calm(page)
  const tops = await page
    .locator('.disk')
    .first()
    .evaluate((disk) => {
      const ways = disk.getAnimations()
      const ends = Math.max(...ways.map(({ effect }) => Number(effect!.getTiming().duration)))
      const top = document.querySelector('.tower')!.getBoundingClientRect().top
      return Array.from({ length: 21 }, (_, step) => {
        for (const way of ways) way.currentTime = (ends * step) / 20
        return disk.getBoundingClientRect().top - top
      })
    })
  expect(Math.min(...tops)).toBeLessThan(48)
  expect(tops.at(-1), 'it lands').toBeGreaterThan(100)
})

test('another height waits for the next tower', async ({ page }) => {
  await openTower(page)
  const disks = page.locator('output')
  const heading = (number: number) => page.getByRole('heading', { name: `Fab #${number}` })
  await expect(disks).toHaveText('3 disks')
  // Nobody has touched this one.
  await page.getByRole('button', { name: 'More disks' }).click()
  await expect(heading(3)).toBeVisible()
  await expect(disks).toHaveText('4 disks')
  const { from, to } = await way(page)
  await page.keyboard.press(`${from}`)
  await page.keyboard.press(`${to}`)
  await expect(page.getByText('Moves 1 · Target 15')).toBeVisible()
  await page.getByRole('button', { name: 'More disks' }).click()
  await expect(disks).toHaveText('Next: 5 disks')
  await expect(page.getByText('Moves 1 · Target 15')).toBeVisible()
  await page.getByRole('button', { name: 'New tower' }).click()
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(heading(4)).toBeVisible()
  await expect(disks).toHaveText('5 disks')
  await expect(page.getByText('Moves 0 · Target 31')).toBeVisible()
})
