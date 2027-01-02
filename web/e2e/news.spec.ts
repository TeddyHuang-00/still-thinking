import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { loadSave, open, openMenu, pack, reload, sample, still, test } from './helpers'

/** A game from before there were any news. */
const old = (version = 1, name = '') => pack(sample(name, version))
const news = (page: Page) => page.getByRole('dialog', { name: 'What’s new' })

/** Every version there has been. */
const versions = readdirSync(join(import.meta.dirname, '../src/releases'))
  .filter((name) => /^\d+$/.test(name))
  .map(Number)
  .sort((a, b) => a - b)

/** Turns the pages of the news and tells what is on them, from the open one to the last. */
async function* pages(page: Page) {
  const place = (await news(page).textContent())!.match(/(\d+) of (\d+)/)!
  const [from, last] = [Number(place[1]), Number(place[2])]
  for (let at = from; at <= last; at++) {
    await expect(news(page)).toContainText(`${at} of ${last}`)
    yield (await news(page).textContent())!
    if (at < last) await news(page).getByRole('button', { name: 'Next' }).click()
  }
}

test('somebody who comes back is told once what is new', async ({ page }) => {
  await open(page)
  await loadSave(page, old())
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Snake' })).toBeVisible()
  await reload(page)
  await expect(news(page)).toContainText('1 of ')
  const trial = news(page).getByRole('button', { name: 'Try it' })
  for await (const words of pages(page)) if (words.includes('A toy box')) break
  const place = (await news(page).textContent())!.match(/\d+ of \d+/)![0]
  await trial.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'toybox')
  // Even where the words change with the theme, the news stay where they are.
  await expect(news(page)).toContainText(place)
  await expect(page.locator('main')).toContainText('robots')
  await news(page).getByRole('button', { name: 'Change back' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'book')
  for await (const _ of pages(page));
  await news(page).getByRole('button', { name: 'Let’s play' }).click()
  await expect(news(page)).toBeHidden()
  await reload(page)
  await expect(news(page)).toBeHidden()
})

test('news of a game are for those who have come to it', async ({ page }) => {
  await open(page)
  for (const [save, knows] of [
    ['', false],
    ['-second-volume', true],
  ] as const) {
    await loadSave(page, old(2, save))
    const arrows = page.getByRole('navigation').getByRole('button', { name: 'Arrows' })
    await expect(arrows).toBeVisible({ visible: knows })
    await reload(page)
    await expect(news(page)).toContainText('1 of ')
    const told: string[] = []
    for await (const words of pages(page)) told.push(words)
    expect(told.length).toBeGreaterThan(1)
    expect(told.some((words) => words.includes('A new game: Arrows'))).toBe(knows)
    expect(told.join()).not.toContain('A new game: Password')
    if (!knows) expect(told.join()).not.toContain('Arrows')
    await news(page).getByRole('button', { name: 'Let’s play' }).click()
  }
})

test('version 8 tells a returning player only about Russian and key bindings', async ({ page }) => {
  await open(page)
  await loadSave(page, old(7, '-guests'))
  await reload(page)
  const dialog = news(page)
  await expect(dialog).toContainText('1 of 2')
  await expect(dialog.getByRole('heading', { name: 'Now in Russian' })).toBeVisible()
  await expect(dialog).toContainText('Русский')
  await dialog.getByRole('button', { name: 'Next' }).click()
  await expect(dialog).toContainText('2 of 2')
  await expect(dialog.getByRole('heading', { name: 'Your keys, your call' })).toBeVisible()
  await expect(dialog).toContainText('Menu → Keys')
  await expect(dialog).toContainText('Vim')
  await expect(dialog).toContainText('Press Tab on a keyboard')
  await dialog.getByRole('button', { name: 'Let’s play' }).click()
  await reload(page)
  await expect(news(page)).toBeHidden()
})

test('the French Keys card keeps its play button in view on a small CRT', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page, '/fr/?theme=crt', { save: old(7, '-new') })
  const dialog = page.getByRole('dialog', { name: 'Nouveautés' })
  await dialog.getByRole('button', { name: 'Suivant' }).click()
  await expect(dialog).toContainText('Tab')
  await still(page)
  await expect(dialog.getByRole('button', { name: 'C’est parti' })).toBeInViewport({ ratio: 1 })
})

test('somebody new has nothing to catch up with', async ({ page }) => {
  await open(page)
  await page.locator('[data-cell="0"]').click()
  await reload(page)
  await expect(news(page)).toBeHidden()
})

test('the menu tells which version this is', async ({ page }) => {
  await open(page)
  await openMenu(page, 'About')
  // None of them may be left out.
  expect(versions).toEqual(versions.map((_, at) => at + 1))
  const about = page.getByRole('dialog')
  await expect(about.getByText(`Version ${versions.length}`, { exact: true })).toBeVisible()
  const commit = await page.locator('meta[name="commit"]').getAttribute('content')
  await expect(about.getByRole('link', { name: commit!.slice(0, 7) })).toHaveAttribute(
    'href',
    `https://github.com/TeddyHuang-00/still-thinking/commit/${commit}`,
  )
})

test('news can be dismissed while the engine checks which stories to show', async ({ page }) => {
  await open(page)
  await openMenu(page, 'About')
  // Let the share card request its own snapshot before holding the news.
  await expect(page.getByRole('heading', { name: 'Share' })).toBeVisible()
  const hold = await page.evaluateHandle(() => {
    const requested = Promise.withResolvers<void>()
    const ready = Promise.withResolvers<void>()
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (
      message,
      options?: StructuredSerializeOptions | Transferable[],
    ) {
      const post = () =>
        send.call(this, message, Array.isArray(options) ? { transfer: options } : options)
      if (message.type !== 'snapshot') return post()
      Worker.prototype.postMessage = send
      requested.resolve()
      void ready.promise.then(post)
    }
    return { requested: requested.promise, release: ready.resolve }
  })
  await page.getByRole('button', { name: 'See what’s new' }).click()
  await hold.evaluate(({ requested }) => requested)
  await still(page)
  await expect(page.getByRole('dialog', { name: 'Thinking…' })).toBeVisible()
  await page.keyboard.press('Escape')
  await hold.evaluate(({ release }) => release())
  await still(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await openMenu(page, 'About')
  await page.getByRole('button', { name: 'See what’s new' }).click()
  await expect(news(page)).toBeVisible()
})

test('the news can be read again', async ({ page }) => {
  await open(page)
  await openMenu(page, 'About')
  await page.getByRole('button', { name: 'What’s new' }).click()
  await expect(news(page).getByRole('heading', { name: 'A much older terminal' })).toBeVisible()
  // Every version has some, except for the first.
  await expect(news(page).getByRole('heading', { level: 3 })).toHaveCount(versions.length - 1)
})
