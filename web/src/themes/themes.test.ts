import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { themes as known } from '.'
import type { Theme } from './types'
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
    Object.entries(themes).map(async ([id, load]) =>
      Object.keys((await load()).palettes).map((mode) => ({ id, mode })),
    ),
  )
).flat()

test.each(Object.keys(themes))('%s has a name for each palette', async (id) => {
  const { palettes, terms, usual } = await themes[id]!()
  for (const { palettes: names } of Object.values(terms)) {
    expect(Object.keys(names).sort()).toEqual(Object.keys(palettes).sort())
  }
  for (const device of ['light', 'dark'] as const) {
    const palette = palettes[usual(device)]
    expect(palette).toBeDefined()
    expect(palette!.secret, 'nobody starts with a secret').toBeUndefined()
  }
})

describe.each(cases)('$id theme, $mode', ({ id, mode }) => {
  test('text is readable', async () => {
    const { palettes } = await themes[id]!()
    const { background, surface, text, textSoft, danger, games } = palettes[mode]!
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

test('nothing else takes the names of the variables that themes set', async () => {
  const theme = await themes.book!()
  const names = Object.keys(cssVariables(theme, Object.keys(theme.palettes)[0]!))
  const taken = new RegExp(`(@property |style:|[;{]\\s*)(${names.join('|')})(?=[\\s:=])`)
  const source = join(import.meta.dirname, '..')
  const files = readdirSync(source, { recursive: true, encoding: 'utf8' })
  for (const file of files.filter((file) => /\.(svelte|css)$/.test(file))) {
    expect(readFileSync(join(source, file), 'utf8').match(taken)?.[2], file).toBeUndefined()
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
