import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { themes } from '.'
import type { Mode } from './types'

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

const cases = Object.keys(themes).flatMap((id) =>
  (['light', 'dark'] as Mode[]).map((mode) => ({ id, mode })),
)

describe.each(cases)('$id theme, $mode', ({ id, mode }) => {
  test('text is readable', async () => {
    const { palettes } = await themes[id]!()
    const { background, surface, text, textSoft, danger, games } = palettes[mode]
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
