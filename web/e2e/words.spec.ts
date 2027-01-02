import { expect, type Page } from '@playwright/test'
import { busyGame, calm, loadSave, open, openMenu, reload, test } from './helpers'

/** The last page, which has another name in plain words. Dialogs may hide it from readers. */
const last = (page: Page) => page.locator('nav button').last()

test('the CRT starts in Chinese without fetching a second set of dictionaries', async ({
  page,
}) => {
  const dictionaries: string[] = []
  page.on('request', (request) => {
    const match = request.url().match(/\/assets\/(menu|later|shell)-[^/]+\.js$/)
    if (match) dictionaries.push(match[1]!)
  })
  await open(page, '/zh/?theme=crt')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.locator('main')).toContainText('扫雷')
  expect(dictionaries.sort()).toEqual(['later', 'menu', 'shell'])
})

test('an unavailable starting language falls back to English throughout the theme', async ({
  page,
}) => {
  await page.route(/\/assets\/de-[^/]+\.js$/, (route) => route.abort())
  await open(page, '/de/?theme=terminal')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible()
  await openMenu(page, 'Look')
  await expect(page.getByRole('radio', { name: 'Terminal', exact: true })).toBeChecked()
})

test('a late Plain words download cannot put the old theme back', async ({ page }) => {
  await open(page)
  let release = () => {}
  const wait = new Promise<void>((resolve) => (release = resolve))
  const plain = /\/assets\/plain-[^/]+\.js$/
  await page.route(plain, async (route) => {
    await wait
    await route.continue()
  })
  await openMenu(page, 'Look')
  const requested = page.waitForRequest(plain)
  await page.getByRole('radio', { name: 'Garden' }).check({ force: true })
  await requested
  await page.getByRole('radio', { name: 'Editor' }).check({ force: true })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'editor')
  release()
  await calm(page)
  expect(await page.locator('html').getAttribute('data-theme')).toBe('editor')
  expect(await page.evaluate(() => localStorage.getItem('still-thinking:theme'))).toBe('editor')
})

test('Plain words stays off if the translation never arrives', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('still-thinking:options:garden', JSON.stringify({ words: false })),
  )
  await page.route(/\/assets\/plain-[^/]+\.js$/, (route) => route.abort())
  await open(page, '/?theme=garden', { save: busyGame() })
  await openMenu(page, 'Look')
  const plain = page.getByRole('switch', { name: 'Plain words' })
  await expect(plain).not.toBeChecked()
  await plain.click()
  await calm(page)
  await expect(plain).not.toBeChecked()
  await expect(last(page)).toHaveText('Training')
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Check your connection')
  const saved = await page.evaluate(() => localStorage.getItem('still-thinking:options:garden'))
  expect(JSON.parse(saved!).words).toBe(false)
})

test('some themes do without the words of the trade, unless they are wanted', async ({ page }) => {
  await open(page, '/?theme=toybox')
  await loadSave(page, busyGame())
  await expect(last(page)).toHaveText('Progress')
  await expect(page.locator('main')).not.toContainText(/agent|copilot/i)

  await openMenu(page, 'Look')
  await page.getByRole('switch', { name: 'Plain words' }).click()
  // The menu stays open while the words behind it change.
  await expect(last(page)).toHaveText('Training')
  await expect(page.getByRole('switch', { name: 'Plain words' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('main')).toContainText(/agent/i)

  await reload(page)
  await expect(last(page)).toHaveText('Training')
})

test('the language picker shows each language by its own name alone', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await expect(page.getByRole('dialog').locator('button[lang]')).toHaveText([
    'English',
    '简体中文',
    '日本語',
    '한국어',
    'Español',
    'Deutsch',
    'Français',
    'Русский',
  ])
})

test('Russian can be selected, reloaded and used with plain words', async ({ page }) => {
  await open(page, '/?theme=garden', { save: busyGame() })
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('button', { name: 'Русский', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(last(page)).toHaveText('Успехи')
  await expect(page.locator('main')).toContainText(/робот/i)
  await reload(page)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Всё ещё думает')
  await page.getByRole('button', { name: 'Меню', exact: true }).click()
  await page.getByRole('switch', { name: 'Простые слова' }).click()
  await expect(last(page)).toHaveText('Обучение')
})

test('plain words come in every language', async ({ page }) => {
  await open(page, '/?theme=garden')
  await loadSave(page, busyGame())
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('button', { name: '简体中文' }).click()
  await expect(last(page)).toHaveText('成长')
  await expect(page.locator('main')).not.toContainText(/智能体|副驾/)
})

test('other themes keep their words', async ({ page }) => {
  await open(page, '/?theme=book')
  await loadSave(page, busyGame())
  await expect(last(page)).toHaveText('Training')
  await openMenu(page, 'Look')
  await expect(page.getByRole('switch', { name: 'Plain words' })).toHaveCount(0)
  await page.getByRole('dialog').getByText('Garden').click()
  await expect(last(page)).toHaveText('Progress')
  await expect(page.getByRole('switch', { name: 'Plain words' })).toBeChecked()
})

test('a missing story in a theme that never opened cannot block a language change', async ({
  page,
}) => {
  await open(page)
  await page.route(/\/assets\/tale-[^/]+\.js$/, (route) => route.abort())
  await openMenu(page, 'Look')
  // A fast failure can restore Printout before the click itself has finished.
  const novel = page.getByRole('radio', { name: 'Visual novel' })
  await page.locator('label', { has: novel }).click()
  await expect(page.getByText('The theme didn’t arrive.')).toBeVisible()
  await expect(novel).not.toBeChecked()
  await expect(page.getByRole('radio', { name: 'Printout' })).toBeChecked()
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('button', { name: 'Français' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'book')
})

test('a language that fails to load leaves the previous choice intact', async ({
  page,
  browserName,
}) => {
  const german = /\/assets\/de-[^/]+\.js$/
  await page.route(german, (route) => route.abort())
  await open(page)
  const saved = () => page.evaluate(() => localStorage.getItem('still-thinking:language'))
  const previous = await saved()
  const choose = page.getByRole('button', { name: 'Language', exact: true })
  const picker = page.getByRole('dialog', { name: 'Language' })
  const deutsch = picker.getByRole('button', { name: 'Deutsch' })
  await choose.click()
  await deutsch.click()
  await calm(page)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await saved()).toBe(previous)
  await expect(picker.getByRole('alert')).toBeVisible()
  await page.unroute(german)
  // Firefox and WebKit remember a failed module import until the document changes.
  if (browserName === 'firefox' || browserName === 'webkit') {
    await picker.getByRole('button', { name: 'Reload', exact: true }).click()
    await expect(picker).toBeHidden()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(await saved()).toBe(previous)
    await choose.click()
  }
  await deutsch.click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(picker).toBeHidden()
  expect(await saved()).toBe('de')
})
