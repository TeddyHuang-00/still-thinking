import { expect } from '@playwright/test'
import { busyGame, calm, cell, go, loadSave, open, test } from './helpers'

for (const connection of [{ saveData: true }, { effectiveType: '2g' }]) {
  test(`only the visible game downloads on a limited connection, ${Object.keys(connection)[0]}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => Object.defineProperty(navigator, 'connection', { value }),
      connection,
    )
    const paths: string[] = []
    page.on('request', (request) => paths.push(new URL(request.url()).pathname))
    await open(page, '/', { save: busyGame() })
    const games = () =>
      paths.filter((path) =>
        /\/(Merge|Tower|Snake|Sudoku|Pipes|Arrows|Nonogram|Password|Reversi|Life|Progress|Menu)-[^/]+\.js$/.test(
          path,
        ),
      )
    expect(games()).toEqual([])
    await go(page, '2048')
    await expect(page.getByRole('heading', { name: /Refinery #/ })).toBeVisible()
    await calm(page)
    expect(games()).toEqual([expect.stringContaining('/Merge-')])
  })
}

test('agent boards download separately from the board and 2048 spending controls', async ({
  page,
}) => {
  let finish = () => {}
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  await open(page)
  const held = new Promise<void>((resolve) => (finish = resolve))
  const boards = /\/assets\/Bots-[^/]+\.js$/
  await page.route(boards, async (route) => {
    await held
    await route.fallback()
  })
  const asked = page.waitForRequest(boards)
  const opening = loadSave(page, busyGame())
  try {
    await asked
    await expect(cell(page, 0)).toBeVisible()
    await page.getByRole('navigation').getByRole('button', { name: '2048' }).click()
    const keep = page.getByRole('radio', { name: 'Save it' })
    await page.locator('label', { has: keep }).click()
    await expect(keep).toBeChecked()
  } finally {
    finish()
    await opening
  }
  await expect(page.getByRole('heading', { name: 'Your 2 agents' })).toBeVisible()
})

test('a slow queue cannot hold the board hostage', async ({ page }) => {
  let finish = () => {}
  const waiting = new Promise<void>((resolve) => (finish = resolve))
  const queue = /\/assets\/Queue-[^/]+\.js$/
  await page.route(queue, async (route) => {
    await waiting
    await route.continue()
  })
  const asked = page.waitForRequest(queue)
  const opening = open(page, '/', { save: busyGame({ owned: { queue: 1 } }) })
  try {
    await asked
    await expect(cell(page, 0)).toBeVisible()
  } finally {
    finish()
    await opening
  }
  await expect(page.getByRole('heading', { name: 'Queue' })).toBeAttached()
})
