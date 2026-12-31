import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { offered, themes as known } from '.'
import type { MenuWords } from '../text/en/menu'
import { fits, marks } from './options'
import type { Names, Theme } from './types'
import { cssVariables } from './variables'

const themes: Record<string, () => Promise<Theme>> = known

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

const cases = (
  await Promise.all(
    Object.entries(themes).map(async ([id, load]) => {
      const { palettes, styles } = await load()
      return Object.entries({ usual: palettes, ...styles }).flatMap(([style, palettes]) =>
        Object.entries(palettes).map(([mode, palette]) => ({ id, style, mode, palette })),
      )
    }),
  )
).flat()

const menus = import.meta.glob<MenuWords>('../text/*/menu.ts', { import: 'default', eager: true })
/** What everything about a theme is called, by language. */
const namesOf = (id: (typeof offered)[number]) =>
  Object.entries(menus).map(([path, { looks }]) => [path, looks[id] as Names] as const)

test.each(offered)('%s has a name for each palette', async (id) => {
  const { palettes } = await themes[id]!()
  for (const [path, names] of namesOf(id)) {
    expect(Object.keys(names.palettes).sort(), path).toEqual(Object.keys(palettes).sort())
  }
})

test.each(Object.keys(themes))('%s starts with a palette that is no secret', async (id) => {
  const { palettes, usual } = await themes[id]!()
  for (const device of ['light', 'dark'] as const) {
    const palette = palettes[usual(device)]
    expect(palette).toBeDefined()
    expect(palette!.secret).toBeUndefined()
  }
})

test.each(Object.keys(themes))('%s has all of its palettes in every style', async (id) => {
  const { palettes, styles, styledBy = 'style', options = {} } = await themes[id]!()
  if (!styles) return
  const style = options[styledBy]
  const others = style?.is === 'choice' ? style.of.filter((one) => one !== style.usual()) : []
  expect(Object.keys(styles)).toEqual(others)
  for (const each of Object.values(styles)) {
    expect(Object.keys(each).sort()).toEqual(Object.keys(palettes).sort())
  }
})

test.each(offered)('%s has a name for each option and each answer', async (id) => {
  const { options = {} } = await themes[id]!()
  for (const [option, what] of Object.entries(options)) {
    expect(fits(what, what.usual()), option).toBe(true)
  }
  for (const [path, { options: names = {} }] of namesOf(id)) {
    expect(Object.keys(names).sort(), path).toEqual(Object.keys(options).sort())
    for (const [option, what] of Object.entries(options)) {
      expect(names[option]!.name, `${option} in ${path}`).toBeTruthy()
      const answers = what.is === 'choice' ? [...what.of] : []
      expect(Object.keys(names[option]!.of ?? {}), `${option} in ${path}`).toEqual(answers)
    }
  }
})

test('what a browser kept is used only if it is still an answer', () => {
  const paper = { is: 'choice', of: ['blank', 'dotted'], usual: () => 'blank' } as const
  expect(['dotted', 'striped', 1, null].map((value) => fits(paper, value))).toEqual([
    true,
    false,
    false,
    false,
  ])
  const glow = { is: 'amount', usual: () => 0.5 } as const
  expect([0, 1, 1.1, -1, NaN, '1'].map((value) => fits(glow, value))).toEqual([
    true,
    true,
    false,
    false,
    false,
    false,
  ])
  const lines = { is: 'switch', usual: () => true } as const
  expect(
    marks({ paper, glow, lines }, (id) => ({ paper, glow, lines })[id as 'glow'].usual()),
  ).toEqual({
    data: { paper: 'blank', lines: 'on' },
    variables: { '--theme-glow': '0.5' },
  })
})

describe.each(cases)('$id theme, $style $mode', ({ palette }) => {
  test('text is readable', () => {
    const { background, surface, text, textSoft, danger, games } = palette
    for (const under of [background, surface]) {
      for (const over of [text, textSoft, danger, ...Object.values(games).map((g) => g.accent)]) {
        expect(contrast(over, under), `${over} on ${under}`).toBeGreaterThanOrEqual(4.5)
      }
    }
    for (const { accent, onAccent } of Object.values(games)) {
      expect(contrast(onAccent, accent)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

test('dark mode is the one that the player chose', () => {
  const root = join(import.meta.dirname, '..')
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(svelte|css)$/.test(file)) continue
    // The build can only make this follow the device.
    expect(readFileSync(join(root, file), 'utf8'), file).not.toContain('light-dark(')
  }
})

test('colours and fonts are set only by themes', () => {
  const root = join(import.meta.dirname, '..')
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.(svelte|css)$/.test(file) && !file.startsWith('themes'),
  )
  expect(files.length).toBeGreaterThan(0)
  for (const file of files) {
    const source = readFileSync(join(root, file), 'utf8')
    const literal = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(|font-family:(?!\s*var\()/i
    expect(source.match(literal)?.[0], file).toBeUndefined()
  }
})

test('everything can be read on the keys of a streamer', async () => {
  const { palettes, styles } = await themes.stream!()
  for (const { own, textSoft } of [palettes, ...Object.values(styles!)].flatMap(Object.values)) {
    expect(contrast(textSoft, own['--slot'])).toBeGreaterThanOrEqual(4.5)
    for (const ground of ['--deck', '--deck-key']) {
      for (const ink of ['--deck-text', '--deck-soft', '--deck-accent', '--deck-danger']) {
        expect(contrast(own[ink], own[ground]), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
    expect(contrast(own['--on-host'], own['--host'])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(own['--on-second'], own['--second'])).toBeGreaterThanOrEqual(4.5)
  }
})

test('everything can be read on the plates of a novel', async () => {
  const { palettes, styles } = await themes.novel!()
  for (const { own, surface, background, text, textSoft } of [
    palettes,
    ...Object.values(styles!),
  ].flatMap(Object.values)) {
    for (const ground of [surface, background, own['--slot']]) {
      for (const ink of [text, textSoft, own['--gold-ink']]) {
        expect(contrast(ink, ground), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
    expect(contrast(own['--host-ink'], surface)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(own['--on-host'], own['--host'])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(own['--on-second'], own['--second'])).toBeGreaterThanOrEqual(4.5)
  }
})

test('nothing else takes the names of the variables that themes set', async () => {
  const theme = await themes.book!()
  const names = Object.keys(cssVariables(theme, Object.values(theme.palettes)[0]!, 'en'))
  const taken = new RegExp(`(@property |style:|[;{]\\s*)(${names.join('|')})(?=[\\s:=])`)
  const source = join(import.meta.dirname, '..')
  const files = readdirSync(source, { recursive: true, encoding: 'utf8' })
  // It has a whole palette of its own, which the next test looks at.
  const other = 'themes/stream/deck.css'
  for (const file of files.filter((file) => /\.(svelte|css)$/.test(file) && file !== other)) {
    expect(readFileSync(join(source, file), 'utf8').match(taken)?.[2], file).toBeUndefined()
  }
})

test('what a theme says for itself wins over what it shares, in any order', () => {
  // A build may load the two files in another order than they are named in.
  const shared = readFileSync(join(import.meta.dirname, 'cosy/look.css'), 'utf8')
  const sharing = [...shared.matchAll(/data-theme='(\w+)'/g)].map(([, id]) => id!)
  expect(sharing).toEqual(expect.arrayContaining(['stream', 'novel']))
  for (const id of new Set(sharing)) {
    const folder = join(import.meta.dirname, id)
    for (const file of readdirSync(folder).filter((name) => /\.(css|svelte)$/.test(name))) {
      const own = readFileSync(join(folder, file), 'utf8').matchAll(
        /:root((?:\[[^\]]*\])*\[data-theme=[^{ ]*)/g,
      )
      for (const [, marks] of own) expect(marks, file).toMatch(/^\[data-theme\]\[data-theme='/)
    }
  }
})

test('nothing needs a blur to be readable', () => {
  const root = join(import.meta.dirname, '..')
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  const blurred = files.filter(
    (file) =>
      /\.(svelte|css)$/.test(file) &&
      readFileSync(join(root, file), 'utf8').includes('backdrop-filter'),
  )
  // Some browsers accept it and then don't draw it, and nobody can tell from here.
  expect(blurred).toEqual([])
})

test('stripes name their colour space', () => {
  const root = join(import.meta.dirname, '..')
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  const stripes = files
    .filter((file) => /\.(svelte|css)$/.test(file))
    .flatMap(
      (file) =>
        readFileSync(join(root, file), 'utf8').match(/repeating-linear-gradient\([^,]*,/g) ?? [],
    )
  expect(stripes.length).toBeGreaterThan(10)
  // Or Firefox loses most of them where a colour is mixed.
  for (const each of stripes) expect(each).toMatch(/in srgb,$/)
})

test('files that make up one font are all for the same weights, or for none in common', () => {
  const root = import.meta.dirname
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  const styles = files.filter((file) => file.endsWith('.css'))
  const faces = styles.flatMap((file) => {
    const all = readFileSync(join(root, file), 'utf8').match(/@font-face \{[^}]*\}/g) ?? []
    return all.map((face) => {
      const the = (property: string) => face.match(new RegExp(`${property}: ([^;]+);`))?.[1]
      const weight = (the('font-weight') ?? 'normal').replace('normal', '400')
      const [from = 400, to = from] = weight.split(' ').map(Number)
      return { file, font: `${the('font-family')} ${the('font-style') ?? 'normal'}`, from, to }
    })
  })
  expect(faces.length).toBeGreaterThan(10)
  // Or browsers take the one that fits best, and don't look for letters in the others.
  for (const one of faces) {
    for (const other of faces.filter(({ font }) => font === one.font)) {
      const same = one.from === other.from && one.to === other.to
      expect(same || one.to < other.from || other.to < one.from, `${one.file}: ${one.font}`).toBe(
        true,
      )
    }
  }
})
