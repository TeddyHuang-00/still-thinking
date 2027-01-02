import { gzipSync } from 'node:zlib'
import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  cell,
  faults,
  go,
  lateGames,
  loadSave,
  looks,
  NOW,
  open,
  openMenu,
  pack,
  pass,
  plainTower,
  reload,
  still,
  tabsOf,
  test,
  unpack,
} from './helpers'
import { Traffic } from './world'
import { sheets } from '../src/ui/sticker-sheets'

const late = ['Password', 'Reversi', 'Life']
const pages = [
  'Minesweeper',
  '2048',
  'Hanoi',
  'Snake',
  'Sudoku',
  'Pipes',
  'Nonogram',
  'Arrows',
  'Training',
]

/** Shows the research and the pencil marks as well. */
const study = {
  sudokuMarks: 1,
  sudokuLast: 1,
  sudokuGrids: 1,
  pipesTurn: 1,
  pipesSnug: 1,
  pipesWorks: 1,
  main: 1,
  arrowsTrace: 1,
  arrowsSizes: 3,
  arrowsFlush: 1,
  arrowsGrace: 1,
  arrowsChain: 1,
  arrowsBuffer: 1,
  arrowsForce: 2,
  hooks: 5,
  hookEvents: 6,
  hookEffects: 5,
  nonogramCrosses: 1,
  nonogramSizes: 1,
  nonogramLines: 1,
  nonogramRunning: 1,
  nonogramRoller: 1,
}

async function checkAll(page: Page, names: string[]) {
  for (const name of names) {
    await go(page, name)
    await expect(page.locator('main h2').first()).toBeVisible()
    expect(await faults(page), name).toEqual([])
  }
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility faults, ${colorScheme}`, async ({ page, isMobile }) => {
    await page.emulateMedia({ colorScheme })
    await open(page)
    await cell(page, 27).click()
    await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
    expect(await faults(page)).toEqual([])
    await page.getByRole('button', { name: 'How to play' }).click()
    expect(await faults(page), 'cards').toEqual([])
    await page.getByRole('button', { name: 'Let’s play' }).click()
    await loadSave(page, busyGame({ owned: { plug: 1, surge: 1, ...study } }))
    await checkAll(page, pages)
    await loadSave(page, lateGames({ password: {}, reversi: {}, life: {} }))
    await checkAll(page, late)
    for (const tab of tabsOf(isMobile)) {
      await openMenu(page, tab)
      if (tab === 'About') await expect(page.getByRole('heading', { name: 'Share' })).toBeVisible()
      expect(await faults(page), tab).toEqual([])
      if (tab !== 'About') await page.getByRole('button', { name: 'Close' }).click()
    }
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Log', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Cold start' })).toBeVisible()
    expect(await faults(page), 'stickers').toEqual([])
    await page.getByRole('button', { name: 'Statistics' }).click()
    await expect(page.getByText('Upgrades bought')).toBeVisible()
    expect(await faults(page), 'figures').toEqual([])
  })
}

for (const [theme, colorScheme, style] of [
  ['terminal', 'dark', undefined],
  ['terminal', 'light', undefined],
  ['crt', 'dark', undefined],
  ['editor', 'dark', undefined],
  ['editor', 'light', undefined],
  ['editor', 'dark', 'islands'],
  ['editor', 'light', 'islands'],
  ['research', 'light', undefined],
  ['research', 'dark', undefined],
  ['garden', 'light', undefined],
  ['garden', 'dark', undefined],
  ['toybox', 'light', undefined],
  ['toybox', 'dark', undefined],
  ['film', 'light', undefined],
  ['film', 'dark', undefined],
  ['stream', 'light', undefined],
  ['stream', 'dark', undefined],
  ['novel', 'light', undefined],
  ['novel', 'dark', undefined],
] as const) {
  test(`has no accessibility faults with a layout of its own, ${[theme, style, colorScheme].filter(Boolean).join(' ')}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    if (style) {
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
        `still-thinking:options:${theme}`,
        JSON.stringify({ style }),
      ] as const)
    }
    await open(page, `/?theme=${theme}`)
    await loadSave(page, busyGame({ owned: { plug: 1, surge: 1, ...study } }))
    await checkAll(page, pages)
    await loadSave(page, lateGames({ password: {}, reversi: {}, life: {} }))
    await checkAll(page, late)
    if (!['terminal', 'crt', 'editor'].includes(theme)) return
    const line = page.getByRole('textbox', { name: 'Command line' })
    await line.fill('help')
    await line.press('Enter')
    await expect(page.getByRole('log')).toBeVisible()
    expect(await faults(page), 'help').toEqual([])
  })
}

test('works in a theme that has nothing to do with paper', async ({ page }) => {
  await open(page, '/?theme=plain')
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await openMenu(page, 'Look')
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await loadSave(page, busyGame())
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: 'Refinery #1' })).toBeVisible()
  await go(page, 'Hanoi')
  await expect(page.getByRole('heading', { name: 'Fab #1' })).toBeVisible()
  await go(page, 'Snake')
  await expect(page.getByRole('heading', { name: 'Power plant #1' })).toBeVisible()
  await go(page, 'Sudoku')
  await expect(page.getByRole('heading', { name: 'Library #1' })).toBeVisible()
  await go(page, 'Pipes')
  await expect(page.getByRole('heading', { name: 'Switchboard #1' })).toBeVisible()
  await go(page, 'Nonogram')
  await expect(page.getByRole('heading', { name: 'Darkroom #1' })).toBeVisible()
})

test('the chosen look is remembered', async ({ page }) => {
  await open(page)
  await openMenu(page, 'Look')
  await page.getByRole('dialog').getByText('Screen').click()
  await reload(page)
  await openMenu(page, 'Look')
  await expect(page.getByRole('radio', { name: 'Screen' })).toBeChecked()
})

for (const [path, menu, save] of [
  ['/ja/?theme=crt', 'メニュー', 'セーブ'],
  ['/de/?theme=editor', 'Menü', 'Spielstand'],
] as const) {
  test(`the manual backup menu fits on a small phone, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.addInitScript((now) => {
      Reflect.deleteProperty(window, 'showSaveFilePicker')
      localStorage.setItem('still-thinking:downloads', JSON.stringify([String(now)]))
    }, NOW)
    await open(page, path)
    await page.getByRole('button', { name: menu, exact: true }).click()
    const dialog = page.getByRole('dialog', { name: menu })
    await dialog.getByRole('group', { name: menu }).getByRole('button', { name: save }).click()
    await expect(dialog.locator('.file [role="status"]')).toBeVisible()
    await still(page)
    expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  })
}

test('the first Russian lesson fits inside the dialog on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/ru/')
  const cards = page.getByRole('dialog', { name: 'Сапёр' })
  await expect(cards.getByRole('listitem')).toHaveCount(3)
  await still(page)
  expect(await cards.evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBe(0)
  const play = cards.getByRole('button', { name: 'Поехали!' })
  await expect(play).toBeInViewport({ ratio: 1 })
  await cards.locator('dd:visible').last().scrollIntoViewIfNeeded()
  await expect(play).toBeInViewport({ ratio: 1 })
  await play.click()
  await expect(cards).toBeHidden()
})

test('never scrolls sideways, even on the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page)
  // Measured from the screen, because phones widen the page to fit what sticks out.
  const overflow = async () => {
    await still(page)
    return page.evaluate(() => document.documentElement.scrollWidth - 320)
  }
  await page.getByRole('button', { name: 'How to play' }).click()
  expect(await overflow(), 'cards').toBeLessThanOrEqual(0)
  await page.getByRole('button', { name: 'Let’s play' }).click()
  const stock = {
    ore: 123_456,
    alloy: 98_765.4,
    hours: 0.0123,
    charge: 99_999,
    insight: 1.23e14,
    flow: 9.87e20,
    plates: 9.87e25,
  }
  // Without a head start, new boards are untouched and may be swapped freely.
  await loadSave(
    page,
    busyGame({ stock, owned: { minesOpening: 0, minesPlots: 4, plug: 1, surge: 1, ...study } }),
  )
  await still(page)
  const amounts = page.locator('[data-stock]')
  await expect(amounts).toHaveCount(8)
  const tooWide = await amounts.evaluateAll(
    (all) => all.filter((one) => one.scrollWidth > one.clientWidth).length,
  )
  expect(tooWide, 'amounts that run into the next').toBe(0)
  const sizes = page.getByRole('group', { name: 'Board size' })
  for (const size of ['Small', 'Medium', 'Large', 'Huge', 'Expert']) {
    await sizes.getByText(size).click()
    await expect(sizes.getByRole('radio', { name: size })).toBeChecked()
    expect(await overflow(), size).toBeLessThanOrEqual(0)
  }
  for (const name of pages) {
    await go(page, name)
    await expect(page.locator('main h2').first()).toBeVisible()
    expect(await overflow(), name).toBeLessThanOrEqual(0)
  }

  // The longest queue there is, with two more places from the album.
  const full = unpack(busyGame({ owned: { queue: 4 } }))
  full.game.feats.got = sheets.flatMap(({ feats }) => feats)
  await loadSave(page, pack(full))
  await go(page, 'Minesweeper')
  await expect(page.locator('main ol > li')).toHaveCount(8)
  expect(await overflow(), 'queue').toBeLessThanOrEqual(0)
})

for (const theme of looks) {
  test(`everything has room on a tablet, ${theme}`, async ({ page }) => {
    await open(page, `/?theme=${theme}`)
    const much = { ore: 1.23e14, alloy: 9.87e25, hours: 9.87e25, charge: 9.87e25 }
    const more = { insight: 9.87e25, flow: 9.87e25, plates: 9.87e25, signals: 9.87e25 }
    await loadSave(page, busyGame({ stock: { ...much, ...more } }))
    for (const width of [768, 800, 1000, 1160]) {
      await page.setViewportSize({ width, height: 900 })
      await still(page)
      const parts = page.locator('nav button, header button, [data-stock]')
      expect(await parts.count()).toBeGreaterThan(16)
      const outside = await parts.evaluateAll(
        (all, width) =>
          all
            .filter((one) => {
              const { left, right } = one.getBoundingClientRect()
              // Only letters count: a dot may sit on a corner.
              const letters = document.createRange()
              letters.selectNodeContents(one.querySelector('.name') ?? one)
              const spills =
                one.scrollWidth > one.clientWidth + 1 &&
                letters.getBoundingClientRect().right > right + 0.5
              return left < 0 || right > width + 0.5 || spills
            })
            .map((one) => one.textContent?.trim()),
        width,
      )
      expect(outside, `${width} wide`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
}

test('nothing is fetched before it is needed', async ({ browser }) => {
  // Without the world of the tests, since that is loaded, too.
  const context = await browser.newContext()
  const traffic = new Traffic(context)
  const page = await context.newPage()
  // By address: unlike this server, others let browsers keep what they have just fetched.
  const sizes = new Map<string, Promise<number>>()
  page.on('response', (response) => {
    const url = response.url()
    // Fetched when all else is there
    if (/\/band-|\?rest$/.test(url) || sizes.has(url)) return
    sizes.set(
      url,
      response.body().then((body) => gzipSync(body).length),
    )
  })
  // Otherwise the page would go on with what may be needed soon.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  // Not with `open`, because newcomers get to see the picture cards as well.
  await page.goto('/')
  await expect(page.getByRole('dialog')).toBeVisible()
  await traffic.rest(page)
  for (const kind of ['wasm', 'css', 'js', 'woff2'])
    expect(
      [...sizes.keys()].some((url) => url.endsWith(`.${kind}`)),
      kind,
    ).toBe(true)
  const total = (await Promise.all(sizes.values())).reduce((sum, size) => sum + size, 0)
  console.log(`first load: ${total} bytes gzipped`)
  expect(total).toBeLessThan(400_000)
  const later =
    /\/(Menu|Languages|Report|Records|News|Share|WhatsNew|AwayDialog|Reminder|Frame|Shop|upgrades|Bots|artist\.svelte|miniature|pictures|sheets|sticker-sheets|[a-z]+-page|Merge|Tower|Snake|Sudoku|Pipes|Nonogram|Arrows|Password|Reversi|Life)-/
  expect([...sizes.keys()].filter((url) => later.test(url))).toEqual([])
  expect([...sizes.keys()].filter((url) => /-ru-[^/]+\.woff2$/.test(url))).toEqual([])
  await context.close()
})

for (const reducedMotion of ['reduce', 'no-preference'] as const)
  test(`things move only for players who like that, ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await open(page)
    const owned = { ...plainTower, minesSweep: 0, minesHelper: 0, plug: 1, surge: 1 }
    await loadSave(page, busyGame({ owned }))
    // Collects everything that changes place or size from now on.
    const moves = await page.evaluateHandle(() => {
      const moves = new Set<string>()
      const moving = ['transform', 'translate', 'scale', 'rotate', '--radius']
      const look = ({ effect }: Animation) => {
        if (!(effect instanceof KeyframeEffect)) return
        const frames = effect.getKeyframes()
        for (const property of moving) {
          const values = new Set(frames.map((frame) => frame[property]).filter(Boolean))
          if (values.size > 1) moves.add(`${effect.target?.className} ${property}`)
        }
      }
      const { animate } = Element.prototype
      Element.prototype.animate = function (...given) {
        const begun = animate.apply(this, given)
        look(begun)
        return begun
      }
      for (const kind of ['animationstart', 'transitionrun'])
        addEventListener(kind, () => document.getAnimations().forEach(look), true)
      return moves
    })
    await page.getByRole('button', { name: /^Next board/ }).click()
    await page.locator('[data-upgrade="minesCrew"]').click()
    await page.locator('[data-upgrade="minesSweep"]').click()
    await still(page)
    await go(page, '2048')
    for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowRight']) await page.keyboard.press(key)
    await still(page)
    await go(page, 'Hanoi')
    await page.keyboard.press('c')
    for (const key of ['n', '1', '3']) await page.keyboard.press(key)
    await still(page)
    await page.keyboard.press('u')
    await still(page)
    await go(page, 'Snake')
    await page.keyboard.press('n')
    await page.keyboard.press('ArrowUp')
    await pass(page, 1)
    await still(page)
    await go(page, 'Sudoku')
    await page.keyboard.press('n')
    for (const key of ['1', '2', '3', '4']) await page.keyboard.press(key)
    await still(page)
    for (const name of ['Pipes', 'Nonogram']) {
      await go(page, name)
      for (const square of [0, 6, 12, 18]) await cell(page, square).click()
      await still(page)
    }
    const seen = await moves.evaluate((moves) => [...moves])
    if (reducedMotion === 'reduce') expect(seen).toEqual([])
    else expect(seen.length).toBeGreaterThan(5)
  })

/** Boxes with a corner that sticks out of the round corner of a box around them. */
const poking = () => {
  const corners = ['Left', 'Right'].flatMap((x) =>
    ['Top', 'Bottom'].map((y) => ({ x, y, name: `border${y}${x}Radius` as 'borderTopLeftRadius' })),
  )
  const seen = (colour: string) => !/^rgba\(.*, 0\)$|\/ 0\)$|transparent/.test(colour)
  const paints = (style: CSSStyleDeclaration) =>
    seen(style.backgroundColor) || (style.borderTopWidth !== '0px' && seen(style.borderTopColor))
  const boxes = [...document.querySelectorAll('body *')]
    .map((box) => ({ box, style: getComputedStyle(box), at: box.getBoundingClientRect() }))
    .filter(({ style, at }) => at.width > 3 && paints(style))
  const near = (a: number, b: number) => Math.abs(a - b) < 2
  const clipped = (box: Element | null, outer: Element): boolean =>
    !!box &&
    box !== outer &&
    (getComputedStyle(box).overflow !== 'visible' || clipped(box.parentElement, outer))
  const edges = (at: DOMRect) => ({
    Left: at.left,
    Right: at.right,
    Top: at.top,
    Bottom: at.bottom,
  })
  return boxes
    .filter(({ style }) => style.overflow === 'visible')
    .flatMap((outer) =>
      boxes
        .filter(({ box }) => box !== outer.box && outer.box.contains(box))
        .filter(({ box }) => !clipped(box.parentElement, outer.box))
        .filter((inner) =>
          corners.some(({ x, y, name }) => {
            const [a, b] = [edges(outer.at), edges(inner.at)] as Record<string, number>[]
            const round = parseFloat(outer.style[name]) - parseFloat(inner.style[name])
            return round > 4 && near(a![x]!, b![x]!) && near(a![y]!, b![y]!)
          }),
        )
        .map(({ box }) => `${box.className} in ${outer.box.className}`),
    )
}

test('nothing pokes out of round corners', async ({ page, isMobile }) => {
  await open(page, '/?theme=terminal')
  await loadSave(page, busyGame())
  for (const name of pages) {
    await go(page, name)
    await expect(page.locator('main h2').first()).toBeVisible()
    await still(page)
    expect(await page.evaluate(poking), name).toEqual([])
  }
  for (const tab of tabsOf(isMobile)) {
    await openMenu(page, tab)
    await still(page)
    expect(await page.evaluate(poking), tab).toEqual([])
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  }
})

/** Lines and shapes that are drawn around some other box than their own, or their button. */
const astray = () => {
  const holds = (box: Element | null) => {
    if (!box) return false
    const { position, transform, translate, scale, rotate, filter } = getComputedStyle(box)
    const moved = [transform, translate, scale, rotate, filter].some((one) => one !== 'none')
    return position !== 'static' || moved
  }
  return [...document.querySelectorAll('body *')]
    .filter((box) => box.checkVisibility() && !holds(box) && !holds(box.closest('button')))
    .flatMap((box) =>
      ['::before', '::after']
        .filter((part) => {
          const { content, position } = getComputedStyle(box, part)
          return content !== 'none' && position === 'absolute'
        })
        .map((part) => box.className + part),
    )
}

for (const theme of looks) {
  test(`every line is drawn around its own box, ${theme}`, async ({ page, isMobile }) => {
    await open(page, `/?theme=${theme}`)
    await loadSave(page, busyGame())
    for (const name of [...pages, 'Training']) {
      await go(page, name)
      await expect(page.locator('main h2').first()).toBeVisible()
      await still(page)
      expect(await page.evaluate(astray), name).toEqual([])
    }
    for (const tab of tabsOf(isMobile)) {
      await openMenu(page, tab)
      await still(page)
      expect(await page.evaluate(astray), tab).toEqual([])
      await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    }
  })
}

/** Pieces of a picture in a window that belong to something outside of that picture. */
const escaped = () =>
  [...document.querySelectorAll<HTMLElement>('dialog[open] :is(.picture, [data-tried]) *')]
    .filter((box) => box instanceof HTMLElement && box.checkVisibility())
    .filter((box) => getComputedStyle(box).position === 'absolute')
    .filter((box) => !box.offsetParent?.closest('.picture, [data-tried]'))
    .map((box) => `${box.className} in ${box.parentElement?.className}`)

/** What is wider than the window that it is in. */
const cramped = () => {
  const dialog = document.querySelector('dialog[open]')!
  const { left, right } = dialog.getBoundingClientRect()
  const wide = [...dialog.querySelectorAll('*')].filter((box) => {
    const at = box.getBoundingClientRect()
    const cut = box.closest('.picture, svg')
    return at.width > 0 && !cut && (at.left < left - 1 || at.right > right + 1)
  })
  return [dialog, ...wide]
    .filter((box) => box !== dialog || dialog.scrollWidth > dialog.clientWidth)
    .map((box) => `${box.tagName} ${box.className}`)
}

/** Words in a dialog that hardly differ from the plain colour behind them. */
const faint = () => {
  const pen = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!
  const paint = (colours: string[]) => {
    pen.clearRect(0, 0, 1, 1)
    for (const colour of colours) {
      pen.fillStyle = colour
      pen.fillRect(0, 0, 1, 1)
    }
    return [...pen.getImageData(0, 0, 1, 1).data]
  }
  const light = (colours: string[]) => {
    const [red, green, blue] = paint(colours).map((part) => {
      const share = part / 255
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
  }
  /** From the first opaque colour to the front, or nothing where a picture is behind. */
  const behind = (box: Element | null, front: string[] = []): string[] | undefined => {
    if (!box) return undefined
    const { backgroundColor, backgroundImage } = getComputedStyle(box)
    const under = getComputedStyle(box, '::before')
    const painted = under.zIndex === '-1' && under.backgroundImage !== 'none'
    if (backgroundImage !== 'none' || painted) return undefined
    const colours = [backgroundColor, ...front]
    return paint([backgroundColor])[3] === 255 ? colours : behind(box.parentElement, colours)
  }
  return [...document.querySelectorAll<HTMLElement>('dialog[open] *')]
    .filter((box) => box.checkVisibility({ opacityProperty: true }))
    .filter((box) => !box.closest('svg, :disabled, [aria-hidden="true"]'))
    .filter((box) => [...box.childNodes].some((one) => one.nodeType === 3 && one.nodeValue?.trim()))
    .filter((box) => {
      const colours = behind(box)
      if (!colours) return false
      const [a, b] = [light(colours), light([...colours, getComputedStyle(box).color])]
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.4
    })
    .map((box) => box.textContent)
}

test('faults like these would be noticed', async ({ page }) => {
  await open(page)
  await openMenu(page, 'Save')
  await still(page)
  await page.locator('dialog[open]').evaluate((dialog) => {
    const plant = (name: string, style: string, inside = '') => {
      const box = document.createElement('div')
      box.className = name
      box.style.cssText = style
      box.innerHTML = inside
      dialog.append(box)
    }
    const colour = 'background-color: #fff; color: #ddd;'
    plant('weak', colour, 'Hardly to be read')
    plant('round', `${colour} border-radius: 20px`, '<div class="square">x</div>')
    plant('wide', 'width: 200vw; height: 1px')
    plant('picture', '', '<div class="loose" style="position: absolute">x</div>')
    const line = document.createElement('style')
    line.textContent = `
      .square { background-color: red }
      .stray::after { content: ''; position: absolute }`
    document.head.append(line)
    plant('stray', 'position: static')
  })
  expect(await page.evaluate(faint)).toContain('Hardly to be read')
  expect(await page.evaluate(poking)).toContain('square in round')
  expect(await page.evaluate(cramped)).toContain('DIV wide')
  expect(await page.evaluate(escaped)).toContain('loose in picture')
  expect(await page.evaluate(astray)).toContain('stray::after')
  expect((await faults(page)).map(({ id }) => id)).toContain('color-contrast')
})

for (const theme of looks) {
  test(`every window holds together, ${theme}`, async ({ page }) => {
    await open(page, `/?theme=${theme}`)
    await loadSave(page, busyGame({ owned: study }))
    const dialog = page.locator('dialog[open]')
    const check = async (name: string, schemes: readonly ('light' | 'dark')[] = ['light']) => {
      await expect(dialog).toBeVisible()
      await still(page)
      for (const faulty of [escaped, cramped, astray]) {
        expect(await page.evaluate(faulty), name).toEqual([])
      }
      for (const colorScheme of schemes) {
        await page.emulateMedia({ colorScheme })
        if (theme !== 'crt')
          await expect(page.locator(`[data-mode="${colorScheme}"]`)).toBeAttached()
        await still(page)
        expect(await page.evaluate(faint), `${name}, ${colorScheme}`).toEqual([])
      }
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
    for (const name of pages.slice(0, -1)) {
      await go(page, name)
      await page.getByRole('button', { name: 'How to play' }).click()
      await check(name)
    }
    for (const name of ['Log', 'Language', 'Feedback']) {
      await page.getByRole('button', { name, exact: true }).click()
      await check(name, ['light', 'dark'])
    }
    await openMenu(page, 'About')
    await page.getByRole('button', { name: 'See what’s new' }).click()
    await check('news', ['light', 'dark'])
  })
}
