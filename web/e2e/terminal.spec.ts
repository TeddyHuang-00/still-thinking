import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  locked,
  open,
  openMenu,
  plainTower,
  reload,
  still,
  stock,
  test,
  unpack,
} from './helpers'

const prompt = (page: Page) => page.getByRole('textbox', { name: 'Command line' })
const output = (page: Page) => page.getByRole('log')
/** What stands above the board. */
const status = (page: Page) => page.locator('main').getByRole('status').first()

async function type(page: Page, ...lines: string[]) {
  for (const line of lines) {
    await prompt(page).fill(line)
    await prompt(page).press('Enter')
    // Nobody is faster, and the engine has to answer first.
    await calm(page)
  }
}

/** Starts in a terminal, with a game that has every page. */
async function start(page: Page, theme: 'terminal' | 'crt' = 'terminal', save = busyGame()) {
  await open(page, `/?theme=${theme}`)
  await loadSave(page, save)
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Pipes' })).toBeVisible()
}

test('the first command hint fits a short line and grows with it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await open(page, '/?theme=terminal')
  await expect(prompt(page)).toHaveAttribute('placeholder', 'Type help')
  await page.getByRole('button', { name: 'Show the output' }).click()
  await expect(output(page)).toContainText('Type help or tap a command.')
  await expect(prompt(page)).not.toHaveAttribute('placeholder')
  await page.getByRole('button', { name: 'Hide the output' }).click()
  await page.setViewportSize({ width: 640, height: 800 })
  await expect(prompt(page)).toHaveAttribute('placeholder', 'Type help or tap a command.')
  await type(page, 'help')
  await expect(prompt(page)).not.toHaveAttribute('placeholder')
})

test('a new player can play by typing', async ({ page }) => {
  await open(page, '/?theme=terminal')
  await type(page, 'help')
  await expect(output(page).getByRole('button', { name: /^dig/ })).toBeVisible()
  await type(page, 'dig c4')
  await expect(status(page)).toContainText('safe left · Flags')
  // The output makes way as soon as a command has nothing to say.
  await expect(output(page)).toBeHidden()
  await type(page, 'dig z99')
  await expect(output(page)).toContainText('off the board')
  await prompt(page).press('Escape')
  await expect(output(page)).toBeHidden()
})

test('every command can be typed before its time', async ({ page }) => {
  await open(page, '/?theme=terminal')
  const names = ['boards', 'general', 'hooks'].flatMap((file) =>
    readFileSync(join(import.meta.dirname, `../src/shell/${file}.ts`), 'utf8').match(
      /(?<=^\s+name: ')\w+/gm,
    )!,
  )
  expect(names.length).toBeGreaterThan(20)
  // Words are suggested with every letter.
  for (const name of [...new Set(names), 'hook']) {
    for (const draft of [name, `${name} `, `${name} 1 `, `${name} win `]) {
      await prompt(page).fill(draft)
    }
  }
  await prompt(page).fill('hook ')
  await expect(page.locator('.suggestions')).not.toContainText('hook')
})

test('cells are called what is written beside the board', async ({ page }) => {
  // So wide that the board lies on its side.
  await page.setViewportSize({ width: 1440, height: 900 })
  await start(page)
  const covered = page.getByRole('gridcell', { name: /covered$/ })
  // With so many tools, some boards are solved at once.
  for (let boards = 0; boards < 20 && (await covered.count()) === 0; boards++)
    await type(page, 'new -f')
  const name = (await covered.last().getAttribute('aria-label'))!
  const [row, column] = name.match(/\d+/g)!
  const letter = 'abcdefghijklm'[Number(column) - 1]!
  await type(page, `flag ${letter}${row}`)
  const mark = (text: string) => page.locator('.rulers i').getByText(text, { exact: true })
  const flag = page.getByRole('gridcell', { name: name.replace('covered', 'flagged') })
  await still(page)
  const box = (await flag.boundingBox())!
  const above = (await mark(letter).boundingBox())!
  const beside = (await mark(row!).boundingBox())!
  const middle = (at: number, length: number) => at + length / 2
  expect(Math.abs(middle(above.x, above.width) - middle(box.x, box.width))).toBeLessThan(4)
  expect(Math.abs(middle(beside.y, beside.height) - middle(box.y, box.height))).toBeLessThan(4)
})

test('every game can be played by typing', async ({ page }) => {
  await start(page, 'terminal', busyGame({ owned: { ...plainTower, mergeWild: 0 } }))
  await type(page, 'cd 2048', 'new -f')
  await expect(page.getByRole('heading', { name: 'Refinery #2' })).toBeVisible()
  await type(page, 'down', 'left; right')
  await expect(prompt(page)).toHaveValue('')

  await type(page, 'cd hanoi', 'new -f')
  await expect(status(page)).toContainText('Moves 0 ·')
  // Disks start on any peg, but one of these has some.
  await type(page, 'move 1 2 -f', 'move 2 3 -f', 'move 3 1 -f')
  await expect(status(page)).not.toContainText('Moves 0 ·')
  await type(page, 'new')
  await expect(output(page)).toContainText('Discard this unfinished board?')
  await type(page, 'n')
  await expect(status(page)).not.toContainText('Moves 0 ·')
  await type(page, 'new -f')
  await expect(status(page)).toContainText('Moves 0 ·')

  await type(page, 'cd pipes', 'turn a1')
  await expect(status(page)).toContainText('Turns 1 ·')

  await type(page, 'cd nonogram', 'cross a1', 'fill a1')
  await expect(output(page)).toContainText('Cross it out again to remove your mark.')
  await type(page, 'cross a1', 'fill b4:d4')
  await expect(status(page)).toContainText('10 to paint')

  await type(page, 'cd arrows', 'send a1:e5')
  await expect(status(page)).not.toContainText('Something is in the way')

  // It may be on its way up, and then it can't turn round.
  await type(page, 'cd snake', 'down; left')
  await expect(status(page)).not.toContainText('Paused')
})

test('the size of the next board can be typed', async ({ page }) => {
  await start(page)
  await type(page, 'cd minesweeper', 'new medium -f', 'dig d4')
  const size = page.getByRole('group', { name: 'Board size' })
  await expect(size.getByRole('radio', { name: 'Medium' })).toBeChecked()
  const board = page.locator('main').getByRole('heading', { name: /#\d+$/ })
  const title = await board.innerText()
  await type(page, 'size small')
  // The board on the desk stays.
  await expect(size).toContainText('Next: Small')
  await expect(board).toHaveText(title)
  await type(page, 'size')
  await expect(output(page)).toContainText('size small')
  await type(page, 'new -f')
  await expect(size.getByRole('radio', { name: 'Small' })).toBeChecked()
  await expect(size).not.toContainText('Next')
  await expect(board).not.toHaveText(title)
})

test('a board that is solved by typing alone is remembered', async ({ page }) => {
  const { solution, given } = unpack(busyGame()).game.sudoku
  const missing = solution.flatMap((digit: number, at: number) =>
    given[at] ? [] : [`${'abcd'[at % 4]}${1 + Math.floor(at / 4)} ${digit}`],
  )
  const write = (cells: string[]) => cells.map((cell) => `write ${cell}`).join('; ')
  const last = missing.pop()
  await start(page)
  await type(page, 'cd sudoku', write(missing.slice(0, 5)))
  await expect(status(page)).toContainText(`${missing.length - 4} cells left`)
  await type(page, `${write(missing.slice(5))}; ${last}`)
  await expect(output(page)).toContainText(`${last.split(' ')[0]}: no such command`)
  await expect(status(page)).toContainText('1 cell left')
  await type(page, `write ${last}`)
  await expect(status(page)).toContainText('Solved')
  await page.getByRole('button', { name: 'Log' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Mouseless' })).toBeVisible()
})

test('a hook is a line, or a card', async ({ page }) => {
  await start(
    page,
    'terminal',
    busyGame({ owned: { arrowsTrace: 1, hooks: 2, hookEvents: 1, hookEffects: 1 } }),
  )
  await type(page, 'when win arrows then rush 2048')
  await expect(output(page)).toContainText('When you win at Arrows then rush the agents of 2048')
  await type(page, 'cd arrows', 'hook 1 off', 'hooks')
  await expect(output(page).getByRole('button', { name: /you win at Arrows/ })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Hook 1' })).not.toBeChecked()
  await type(page, 'when win snake then solve snake')
  await expect(output(page)).toContainText('Pick one of: mines, hanoi')
  await prompt(page).fill('when clock th')
  await prompt(page).press('Tab')
  await expect(prompt(page)).toHaveValue('when clock then ')
})

test('things can be bought, queued and paid for', async ({ page }) => {
  await start(page)
  await expect(stock(page, 'ore')).toHaveText('1.00T')
  await type(page, 'shop')
  await output(page)
    .getByRole('button', { name: /^agent/ })
    .click()
  await expect(page.locator('[data-upgrade="minesCrew"]')).toContainText('3 → 4')
  await type(page, 'buy study')
  await expect(output(page)).toContainText('isn’t on sale here')
})

test('forget gives the same refund warning as Training', async ({ page }) => {
  await start(page)
  await type(page, 'learn streak', 'forget')
  await expect(output(page)).toContainText('get 3 parameters back')
  await type(page, 'n', 'learn')
  await expect(output(page)).toContainText('4 to spend')
  await type(page, 'forget', 'y', 'learn')
  await expect(output(page)).toContainText('7 to spend')
})

test('skills are learnt, switched and used', async ({ page }) => {
  const editions = { number: 5, acclaim: 5e6, lifetime: 1e26, can_forget: true }
  await start(page, 'terminal', busyGame({ editions }))
  await type(page, 'learn growth')
  await type(page, 'learn growth')
  await expect(output(page)).toContainText('off')
  await type(page, 'learn all')
  await type(page, 'learn')
  await expect(output(page)).toContainText('3.00M to spend')
  await type(page, 'buy all')
  await expect(output(page)).toContainText(/Bought \d+ things/)
  await type(page, 'plug hand')
  await expect(output(page)).toContainText('Decided by the load balancer')
})

test('what is behind the locks is only found by those who look around', async ({ page }) => {
  await start(page, 'terminal', locked({ cracked: 3 }))
  const file = (name: RegExp) => output(page).getByRole('button', { name })
  await type(page, 'ls', 'ls ~', 'ls ~/..')
  await expect(file(/^guest\//)).toBeVisible()
  await expect(output(page)).not.toContainText('weather')
  await type(page, 'cd ~guest', 'ls')
  await file(/^weather\//).click()
  await expect(file(/^\d{4}\.txt/)).toHaveCount(3)
  await file(/^0001\.txt/).click()
  await expect(output(page)).toContainText('06:00. 14°, light rain. Read 06:12.')
  await type(page, 'cat 0007.txt')
  await expect(output(page)).toContainText('0007.txt: no such file.')
  await prompt(page).fill('cat /home/guest/weather/0002')
  await prompt(page).press('Tab')
  await expect(prompt(page)).toHaveValue('cat /home/guest/weather/0002.txt ')
})

test('there is no such folder before the first lock is open', async ({ page }) => {
  await start(page, 'terminal', locked({ cracked: 0 }))
  await type(page, 'ls /home/guest', 'cat ~guest/weather/0001.txt')
  await expect(output(page)).toContainText('Empty.')
  await expect(output(page)).toContainText('~guest/weather/0001.txt: no such file.')
})

test('the line completes, remembers and forgives', async ({ page }) => {
  await start(page)
  await prompt(page).fill('cd han')
  await prompt(page).press('Tab')
  await expect(prompt(page)).toHaveValue('cd hanoi/')
  await prompt(page).press('Enter')
  await expect(page.getByRole('heading', { name: 'Fab' })).toBeVisible()
  await type(page, 'hepl')
  await expect(output(page)).toContainText('Did you mean help?')
  await type(page, 'dig a1')
  await expect(output(page)).toContainText('dig works in mines')
  await prompt(page).press('ArrowUp')
  await prompt(page).press('ArrowUp')
  await expect(prompt(page)).toHaveValue('hepl')
})

test('keys of a board don’t get in the way of typing', async ({ page }) => {
  await start(page)
  await page.keyboard.press('/')
  await expect(prompt(page)).toBeFocused()
  await page.keyboard.type('mute')
  await expect(prompt(page)).toHaveValue('mute')
  await expect(page.getByRole('button', { name: 'Turn sound off' })).toBeVisible()
})

test('the Cyrillic positions of the terminal shortcuts leave typed letters alone', async ({
  page,
}) => {
  await open(page, '/ru/?theme=terminal', { save: busyGame() })
  const field = page.getByRole('textbox', { name: 'Командная строка' })
  const body = page.locator('body')
  await body.dispatchEvent('keydown', { key: 'ъ', code: 'BracketRight' })
  await expect(page.getByRole('heading', { name: /Плавильня/ })).toBeVisible()
  await body.dispatchEvent('keydown', { key: 'х', code: 'BracketLeft' })
  await expect(page.getByRole('heading', { name: /Карьер/ })).toBeVisible()
  await body.dispatchEvent('keydown', { key: 'ё', code: 'Backquote' })
  await expect(field).toBeFocused()
  await field.fill('помощь')
  await field.dispatchEvent('keydown', { key: 'ъ', code: 'BracketRight' })
  await calm(page)
  await expect(page.getByRole('heading', { name: /Карьер/ })).toBeVisible()
  await expect(field).toHaveValue('помощь')
  await field.dispatchEvent('keydown', { key: 'с', code: 'KeyC', ctrlKey: true })
  await expect(field).toHaveValue('')
  await field.dispatchEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true })
  await expect(page.getByRole('combobox', { name: 'Поиск команд' })).toBeFocused()
})

test('what the menu offers for a theme can be set by typing', async ({ page }) => {
  await start(page, 'crt')
  await type(page, 'set scanlines off', 'set glow 30%')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-scanlines', 'off')
  expect(await html.evaluate((root) => root.style.getPropertyValue('--theme-glow'))).toBe('0.3')
  await type(page, 'set')
  await expect(output(page).getByRole('button', { name: /^glow.*30%/ })).toBeVisible()
  // A tap switches it back.
  await output(page)
    .getByRole('button', { name: /^scanlines/ })
    .last()
    .click()
  await expect(html).toHaveAttribute('data-scanlines', 'on')
  await type(page, 'set glow lots')
  await expect(output(page)).toContainText('Pick one of: 0%, 50%, 100%')
})

test('numbers and music in the background can be set by typing', async ({ page }) => {
  await start(page, 'terminal', busyGame({ stock: { ore: 1.5e20 } }))
  await type(page, 'numbers names')
  await expect(stock(page, 'ore')).toHaveText('150 Qi')
  await type(page, 'numbers')
  await expect(output(page)).toContainText('engineering')
  await type(page, 'bg on')
  await openMenu(page, 'Sound')
  await expect(page.getByRole('switch', { name: /^Music in the background/ })).toBeChecked()
})

test('the palette finds commands by what they do', async ({ page }) => {
  await start(page)
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: 'Search commands' }).fill('hanoi')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Fab' })).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('an old terminal has keys with numbers', async ({ page }) => {
  await start(page, 'crt')
  await page.keyboard.press('F4')
  await expect(page.getByRole('heading', { name: 'Fab' })).toBeVisible()
  await page.keyboard.press('F1')
  await expect(output(page).getByRole('button', { name: /^move/ })).toBeVisible()
})

test('an old terminal has another colour, for those who know', async ({ page }) => {
  await start(page, 'crt')
  await type(page, 'mode')
  await expect(output(page)).not.toContainText(/amber/i)
  await type(page, 'amber')
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'amber')
  await reload(page)
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'amber')
})

test('every path is a real one', async ({ page }) => {
  await start(page)
  const place = page.locator('footer .input .path')
  const listed = (name: string) =>
    output(page).locator('.entry').last().getByRole('button', { name })
  await type(page, 'pwd')
  await expect(output(page)).toContainText('/home/you/mines')
  await type(page, 'ls')
  await expect(listed('rules.txt')).toBeVisible()
  await expect(listed('Quarry #')).toBeVisible()
  await expect(listed('2048/')).toHaveCount(0)
  await type(page, 'cd ..', 'ls')
  await expect(place).toHaveText('~')
  await expect(listed('2048/')).toBeVisible()
  await expect(listed('readme.txt')).toBeVisible()
  // The board stays on the desk, and can be played from everywhere.
  await expect(page.getByRole('heading', { name: 'Quarry' })).toBeVisible()
  await type(page, 'cd ~guest', 'ls')
  await expect(place).toHaveText('/home/guest')
  await expect(listed('2048/')).toHaveCount(0)
  await type(page, 'cat ~/mines/rules.txt')
  await expect(output(page)).toContainText('Dig every safe square')
  await type(page, 'cat rules.txt')
  await expect(output(page)).toContainText('rules.txt: no such file')
  await type(page, 'cd /', 'cd ..')
  await expect(output(page)).toContainText('There is nothing outside')
  await type(page, 'cd -')
  await expect(place).toHaveText('/home/guest')
  // Pages are found from here, too, and whoever turns to one is there.
  await type(page, 'cd hanoi')
  await expect(place).toHaveText('~/hanoi')
  await type(page, 'cd')
  await expect(place).toHaveText('~')
  await go(page, 'Snake')
  await expect(place).toHaveText('~/snake')
  await go(page, 'Hanoi')
  await expect(place).toHaveText('~/hanoi')
})

test('a list of files can be tapped all the way', async ({ page }) => {
  await start(page)
  const tap = (name: RegExp) =>
    output(page).locator('.entry').last().getByRole('button', { name }).click()
  await type(page, 'ls -a')
  await tap(/^\.\.\//)
  await tap(/^readme/)
  await expect(output(page)).toContainText('Solve these while you wait')
  await type(page, 'ls ~')
  await tap(/^pipes/)
  await expect(page.getByRole('heading', { name: 'Switchboard' })).toBeVisible()
})

test('no command overlooks what it has no use for', async ({ page }) => {
  // Nobody types these on their own.
  const talkative = /^(echo|cowsay|vim|global|war|ping|mail|talk|git|ssh|coffee|hello)$/
  const named = (...files: string[]) => {
    const code = files.map((file) =>
      readFileSync(join(import.meta.dirname, `../src/shell/${file}.ts`), 'utf8'),
    )
    const names = code.join('').match(/(?<=\b(name: |says\(|shrugs\(|press\()')\w+/g)!
    return [...new Set(names)].filter((name) => !talkative.test(name))
  }
  await start(page, 'terminal', locked({ cracked: 3 }))
  const last = output(page).locator('.entry').last()
  const refuses = async (line: string) => {
    await prompt(page).fill(line)
    await prompt(page).press('Enter')
    await expect(last.locator('.typed')).toContainText(line)
    await expect(last.locator('div.bad')).not.toBeEmpty()
  }
  const everywhere = named('general', 'hooks', 'tricks.svelte')
  expect(everywhere.length).toBeGreaterThan(50)
  for (const name of everywhere) await refuses(`${name} banana split`)
  for (const folder of [
    'mines',
    '2048',
    'hanoi',
    'snake',
    'sudoku',
    'pipes',
    'nonogram',
    'arrows',
    'password',
    'reversi',
    'life',
  ]) {
    await type(page, `cd ${folder}`)
    for (const name of named('boards')) await refuses(`${name} c4 banana split`)
  }
})

test('what a command knows by heart may follow a dash', async ({ page }) => {
  await start(page)
  const last = output(page).locator('.entry').last()
  await type(page, 'dig --help')
  await expect(last.getByRole('button', { name: /^dig/ })).toBeVisible()
  await type(page, 'uname -a')
  await expect(last).toContainText('still-thinking 1.')
  await type(page, 'ls -x')
  await expect(last).toContainText('ls has no idea what to do with -x.')
  // Both of these are off, and stay off.
  await type(page, 'bg off', 'bg banana')
  await expect(last).toContainText('Pick one of: on, off.')
  await type(page, 'bg')
  await expect(last).toContainText('on')
})

test('one file stays closed', async ({ page }) => {
  await start(page)
  await type(page, 'cat question.txt')
  await expect(output(page)).toContainText('question.txt: no such file')
  await type(page, 'cd', 'ls', 'cat question.txt')
  await expect(output(page)).toContainText('permission denied')
  await type(page, 'sudo cat question.txt')
  await expect(output(page).locator('.entry').last()).not.toContainText('?')
})

test('leaving asks first', async ({ page }) => {
  await start(page)
  await type(page, 'exit', 'n')
  await expect(prompt(page)).toBeVisible()
  await type(page, 'exit', 'y')
  await expect(prompt(page)).toBeHidden()
  await expect(cell(page, 0)).toBeVisible()
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: 'Refinery' })).toBeVisible()
})
