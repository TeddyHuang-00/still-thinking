import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { hosts, type HostId } from './hosts'
import type { Language } from '../text/speech.svelte'
import { improvise } from './improvise'
import type { Line, Lines } from './lines'
import { manners } from './manners'
import type { Moment } from './moments'
import { faces } from './faces'

/** Languages that are read slowly, because every letter says more. */
const isDense = (words: string) => /[\u3000-\u9fff\uac00-\ud7a3]/.test(words)

const files = import.meta.glob<Lines>('./lines/*/*.ts', { import: 'default', eager: true })
const languages = readdirSync(join(import.meta.dirname, 'lines'))
const ids = Object.keys(hosts) as HostId[]

/** The backup lines have to fit the same bubbles as the regular script. */
function checkLine(language: string, [face, words]: Line) {
  expect(faces).toContain(face)
  expect(words.length, words).toBeLessThanOrEqual(isDense(words) ? 40 : 90)
  if (language === 'zh' || language === 'ja') expect(words).not.toMatch(/[“”‘’…—]|[,.!?](?!\d)/)
  else expect(words).not.toMatch(/['"]/)
  if (language === 'fr') expect(words).not.toMatch(/ [?!:;»%]|« /)
}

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
    const language = path.split('/')[2]!
    for (const line of all) checkLine(language, line)
    expect(new Set(all.map(([, words]) => words)).size).toBe(all.length)
  })
})

test.each(languages)(
  'a missing script in %s still has a greeting and different replies',
  (language) => {
    const script = improvise(language as Language)
    const { meet, hello, back, think, poke } = script
    for (const lines of [meet, hello, back]) expect(lines?.length).toBeGreaterThan(0)
    for (const lines of [think, poke]) {
      expect(new Set(lines?.map(([, words]) => words)).size).toBeGreaterThan(1)
    }
    for (const line of Object.values(script).flat()) checkLine(language, line)
  },
)

test('languages are those of the game', () => {
  const known = readdirSync(join(import.meta.dirname, '../text'), { withFileTypes: true })
  const names = known.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  for (const language of languages) expect(names).toContain(language)
})
