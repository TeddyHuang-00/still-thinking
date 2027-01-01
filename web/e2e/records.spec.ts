import { expect } from '@playwright/test'
import { sheets } from '../src/ui/sticker-sheets'
import {
  almostSolved,
  busyGame,
  cell,
  go,
  loadSave,
  open,
  openMenu,
  pack,
  pass,
  reload,
  still,
  test,
  unpack,
} from './helpers'

test('a new sticker is announced, and kept in the album', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  await page.getByRole('button', { name: /New sticker/ }).click()

  const records = page.getByRole('dialog', { name: 'Log' })
  const stamp = records.locator('[data-feat="helloWorld"]')
  await expect(stamp).toHaveClass(/has/)
  await stamp.click()
  await expect(records.getByRole('status')).toContainText('Hello, world!')
  await expect(records.locator('[data-feat="konami"]')).toContainText('???')
})

for (const [width, height, theme] of [
  [390, 844, 'book'],
  [390, 844, 'crt'],
  [1000, 760, 'terminal'],
  [1440, 900, 'terminal'],
  [1440, 900, 'crt'],
  [390, 844, 'editor'],
  [1440, 900, 'editor'],
  [390, 844, 'research'],
  [1440, 900, 'research'],
  [390, 844, 'garden'],
  [1280, 800, 'garden'],
  [1440, 900, 'toybox'],
  [1440, 900, 'film'],
  [1440, 900, 'stream'],
  [1440, 900, 'novel'],
] as const) {
  test(`a new sticker is in nobody's way, ${theme} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page, `/?theme=${theme}`)
    await loadSave(page, busyGame())
    await loadSave(page, almostSolved())
    await cell(page, 63).click()
    const note = page.getByRole('button', { name: /New sticker/ }).locator('..')
    await expect(note).toBeVisible()
    await still(page)
    const box = (await note.boundingBox())!
    const others = page.locator(
      'header .actions button, header .tools button, .bench > .tools button, nav button, [data-cell], main [data-upgrade]',
    )
    expect(await others.count()).toBeGreaterThan(8)
    const covered = await others.evaluateAll(
      (all, { x, y, width, height }) =>
        all
          .map((one) => ({ text: one.textContent, box: one.getBoundingClientRect() }))
          .filter(
            ({ box }) =>
              box.width > 0 &&
              box.left < x + width &&
              box.right > x &&
              box.top < y + height &&
              box.bottom > y,
          )
          .map(({ text }) => text),
      box,
    )
    expect(covered).toEqual([])
    await note.getByRole('button', { name: 'Close' }).click()
    await expect(note).toBeHidden()
  })
}

test('nothing is given away before its time', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  await pass(page, 6)
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  const log = page.getByRole('dialog', { name: 'Log' })
  await expect(log.getByRole('heading', { level: 3 })).toHaveText([/Cold start/, /Secret/])
  // This one is about a game that the player hasn't met.
  const conflict = log.locator('[data-feat="mergeConflict"]')
  await expect(conflict).toHaveText(/^\s*\?\s*\?\?\?\s*$/)
  await conflict.click()
  await expect(log.getByRole('status')).toContainText('???')
  await expect(log.getByRole('status')).not.toContainText('2048')

  await log.getByRole('button', { name: 'Statistics' }).click()
  await expect(log.getByText('Sand')).toBeVisible()
  for (const later of ['Silicon', 'Chips', 'Tokens', '2048', 'version', 'generation']) {
    await expect(log.getByText(later), later).toHaveCount(0)
  }
})

test('statistics follow the game', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  await page.getByRole('button', { name: 'Statistics' }).click()
  await expect(page.getByRole('heading', { name: 'Wins on your boards' })).toBeVisible()
  const opened = page.getByText('Game open').locator('..')
  const text = await opened.innerText()
  await pass(page, 5)
  await expect(opened).not.toHaveText(text)
  await page.getByText('This version').click()
  await expect(page.getByRole('radio', { name: 'This version' })).toBeChecked()
  await expect(opened).toContainText(/[1-9]\d*s/)
})

test('everything can be read in Chinese, and stays that way', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, 'Hanoi')
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('button', { name: '简体中文' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('heading', { name: '汉诺塔' })).toBeVisible()
  await expect(page).toHaveTitle('思考中 - 放置解谜游戏')
  await reload(page)
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.getByRole('button', { name: '菜单' })).toBeVisible()
})

for (const theme of [
  'book',
  'terminal',
  'crt',
  'editor',
  'research',
  'toybox',
  'film',
  'stream',
  'novel',
]) {
  test(`the way back from an unknown language is in sight (${theme})`, async ({ page }) => {
    await open(page, `/zh/?theme=${theme}`)
    // In both, for those who can't read the first.
    const button = page.getByRole('button', { name: '语言 / Language' })
    await expect(button).toBeInViewport()
    await button.click()
    const dialog = page.getByRole('dialog', { name: '语言' })
    await expect(dialog.getByRole('button', { name: '简体中文' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    await dialog.getByRole('button', { name: 'English' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('button', { name: 'Language', exact: true })).toBeVisible()
  })
}

test('nothing is missing in Chinese', async ({ page }) => {
  await open(page, '/zh/')
  const save = unpack(busyGame({ owned: { arrowsTrace: 1, hooks: 2 } }))
  save.game.volumes = { number: 2, perks: ['renown'], twist: 'arrows', twisted: ['arrows'] }
  save.game.feats.got = sheets.flatMap(({ feats }) => feats)
  await page.getByRole('button', { name: '菜单', exact: true }).click()
  await page.getByRole('button', { name: '存档', exact: true }).click()
  await page.getByLabel('把存档粘贴到这里').fill(pack(save))
  await page.getByRole('button', { name: '查看存档' }).click()
  await expect(page.getByText('要导入的存档')).toBeVisible()
  await page.getByRole('button', { name: '用它替换当前进度' }).click()

  const tabs = page.getByRole('navigation').getByRole('button')
  await expect(tabs).toHaveCount(9)
  for (const tab of await tabs.all()) {
    await tab.click()
    const name = (await tab.innerText()).trim()
    const heading = name === '训练' ? '版本' : name
    await expect(page.locator('main h2').first()).toContainText(heading)
  }

  await page.getByRole('button', { name: '日志', exact: true }).click()
  const log = page.getByRole('dialog', { name: '日志' })
  // The secret ones have a heading, too.
  await expect(log.getByRole('heading', { level: 3 })).toHaveCount(sheets.length + 1)
  await log.locator('[data-feat="inTheKnee"]').click()
  await expect(log.getByRole('status')).toContainText('膝盖中了一箭')
  await log.getByRole('button', { name: '统计' }).click()
  await expect(log.getByText('买过的升级')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: '菜单', exact: true }).click()
  await page.getByRole('button', { name: '关于', exact: true }).click()
  await page.getByRole('button', { name: '看看更新内容' }).click()
  await expect(page.getByRole('dialog', { name: '有什么新东西' })).toContainText('新游戏：箭头')
})

test.describe('a visitor from China', () => {
  test.use({ locale: 'zh-CN' })

  test('is greeted in Chinese', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('dialog', { name: '扫雷' })).toBeVisible()
  })
})

for (const wins of [99, 100]) {
  test(`opening the rules checks all ${wins} wins without first opening the log`, async ({
    page,
  }) => {
    const save = unpack(busyGame())
    const { edition, earlier_editions, earlier_volumes } = save.game.records
    edition.solved[0] = 1
    earlier_editions.solved[0] = 40
    earlier_volumes.solved[0] = wins - 41
    await open(page, '/', { save: pack(save) })
    await page.keyboard.press('?')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Log', exact: true }).click()
    const stamp = page.locator('[data-feat="rtfm"]')
    if (wins === 100) await expect(stamp).toHaveClass(/has/)
    else await expect(stamp).toContainText('???')
  })
}

test('every key can be looked up again', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.keyboard.press(']')
  await expect(page.getByRole('heading', { name: 'Refinery #' })).toBeVisible()
  await page.keyboard.press('?')
  const rules = page.getByRole('dialog', { name: '2048' })
  const tools = rules.getByRole('list').last()
  await expect(tools.getByText('Undo.')).toBeVisible()
  await expect(tools.getByText('Wildcards.')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.keyboard.press('[')
  await expect(page.getByRole('heading', { name: 'Quarry #' })).toBeVisible()

  await openMenu(page, 'Keys')
  const keys = page.getByRole('dialog', { name: 'Menu' })
  await expect(keys.getByText('Undo').first()).toBeVisible()
})
