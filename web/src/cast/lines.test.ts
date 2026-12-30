import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { hosts, type HostId } from './hosts'
import type { Lines } from './lines'
import { manners } from './manners'
import type { Moment } from './moments'
import { faces } from './faces'

/** Languages that are read slowly, because every letter says more. */
const isDense = (words: string) => /[\u3000-\u9fff\uac00-\ud7a3]/.test(words)

const files = import.meta.glob<Lines>('./lines/*/*.ts', { import: 'default', eager: true })
const languages = readdirSync(join(import.meta.dirname, 'lines'))
const ids = Object.keys(hosts) as HostId[]

test('everybody can speak', () => {
  for (const id of ids) expect(files[`./lines/en/${id}.ts`], id).toBeDefined()
  expect(
    Object.keys(files).filter((path) => !ids.some((id) => path.endsWith(`/${id}.ts`))),
  ).toEqual([])
})

describe.each(Object.entries(files))('%s', (path, lines) => {
  test('has something to say about everything', () => {
    for (const moment of Object.keys(manners) as Moment[]) {
      expect(lines[moment]?.length, moment).toBeGreaterThan(0)
    }
  })

  test('uses faces that exist and fits into a bubble', () => {
    const all = Object.values(lines).flat()
    for (const [face, words] of all) {
      expect(faces).toContain(face)
      expect(words.length, words).toBeLessThanOrEqual(isDense(words) ? 40 : 90)
      if (/lines\/(zh|ja)\//.test(path)) expect(words).not.toMatch(/[“”‘’…—]|[,.!?](?!\d)/)
      else expect(words).not.toMatch(/['"]/)
    }
    expect(new Set(all.map(([, words]) => words)).size).toBe(all.length)
  })
})

test('languages are those of the game', () => {
  const known = readdirSync(join(import.meta.dirname, '../text'), { withFileTypes: true })
  const names = known.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  for (const language of languages) expect(names).toContain(language)
})
