import { expect, test, type Page } from '@playwright/test'
import { busyGame, go, loadSave, open, plainTower } from './helpers'

const peg = (page: Page, number: number) => page.locator(`[data-peg="${number - 1}"]`)

async function openTower(page: Page, owned: Record<string, number> = plainTower) {
  await open(page)
  await loadSave(page, busyGame({ owned }))
  await go(page, 'Hanoi')
  await page.getByRole('button', { name: 'New tower' }).click()
  await expect(page.getByRole('heading', { name: 'Tower of Hanoi No. 2' })).toBeVisible()
}

test('a tower can be moved with the mouse', async ({ page }) => {
  await openTower(page)
  for (const [from, to] of [
    [1, 3],
    [1, 2],
    [3, 2],
    [1, 3],
    [2, 1],
    [2, 3],
    [1, 3],
  ] as const) {
    await peg(page, from).click()
    await expect(peg(page, from)).toHaveAttribute('aria-pressed', 'true')
    await peg(page, to).click()
    await expect(peg(page, from)).toHaveAttribute('aria-pressed', 'false')
  }
  await expect(page.getByText('Perfect: done in 7 moves')).toBeVisible()
  await expect(page.getByText('Moved', { exact: true })).toBeVisible()
  await expect(page.getByText('2 solved')).toBeVisible()
})

test('a tower can be moved with number keys or by dragging', async ({ page }) => {
  await openTower(page)
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  await expect(peg(page, 2)).toHaveAccessibleName(/^Peg 2, disks 1 from the bottom/)

  await peg(page, 1).hover()
  await page.mouse.down()
  await peg(page, 3).hover()
  await page.mouse.up()
  await expect(peg(page, 3)).toHaveAccessibleName(/^Peg 3, disks 2 from the bottom/)
  await expect(page.getByText('2 of 7 moves')).toBeVisible()
})

test('a disk is never put on a smaller one', async ({ page }) => {
  await openTower(page)
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  // Nobody types faster than the board answers, but tests do.
  await expect(peg(page, 2)).toHaveAccessibleName(/^Peg 2, disks 1 from the bottom/)
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  // Peg 2 has a smaller disk, so that one is lifted instead.
  await expect(peg(page, 2)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('1 of 7 moves')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(peg(page, 2)).toHaveAttribute('aria-pressed', 'false')
})

test('a guide points at the best move, and moves can be taken back', async ({ page }) => {
  await openTower(page)
  await expect(peg(page, 1)).toHaveAccessibleName(/lift here next/)
  await expect(peg(page, 3)).toHaveAccessibleName(/drop here next/)
  await page.keyboard.press('1')
  await page.keyboard.press('3')
  await expect(page.getByText('1 of 7 moves')).toBeVisible()
  await expect(peg(page, 2)).toHaveAccessibleName(/drop here next/)
  await page.getByRole('button', { name: 'Undo', exact: true }).first().click()
  await expect(page.getByText('0 of 7 moves')).toBeVisible()
})

test('a rule can be bent once', async ({ page }) => {
  await openTower(page, { towerGrip: 1, towerLoose: 1, towerDisks: 2 })
  await expect(page.getByText('1 rule to bend')).toBeVisible()
  // Disks 1 and 2 are a block now.
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  await expect(peg(page, 2)).toHaveAccessibleName(/^Peg 2, disks 2, 1 from the bottom/)
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  await expect(peg(page, 2)).toHaveAccessibleName(/^Peg 2, disks 2, 1, 3 from the bottom/)
  await expect(page.getByText('rule to bend')).toBeHidden()
})

test('a disk that moves by itself goes over the pegs, not through them', async ({ page }) => {
  await openTower(page)
  await page.keyboard.press('1')
  await page.keyboard.press('3')
  await expect(page.getByText('1 of 7 moves')).toBeVisible()
  await page.waitForTimeout(300)
  // Follows the smallest disk from now on.
  const highest = page.evaluate(async () => {
    const disk = document.querySelector('.disk')!
    const tops: number[] = []
    const end = performance.now() + 1000
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame)
      tops.push(disk.getBoundingClientRect().top)
    }
    return Math.min(...tops) - document.querySelector('.tower')!.getBoundingClientRect().top
  })
  await page.keyboard.press('u')
  await expect(page.getByText('0 of 7 moves')).toBeVisible()
  expect(await highest).toBeLessThan(48)
})
