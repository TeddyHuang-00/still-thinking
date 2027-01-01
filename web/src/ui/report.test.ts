import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { Storage } from '../engine/storage'
import { ideaLinkOf, linkOf, saveOf, wordsLinkOf } from './report'

const report = { page: 'Hanoi', version: 'c0ffee'.repeat(7), setup: 'en', save: 'eJy_-' }

const forms = new URL('../../../.github/ISSUE_TEMPLATE/', import.meta.url)

/** Whether a link leads to a form, and fills in fields that it has. */
function filled(href: string, template: string, fields: object) {
  const { pathname, searchParams } = new URL(href)
  expect(pathname).toBe('/TeddyHuang-00/still-thinking/issues/new')
  expect(searchParams.get('template')).toBe(template)
  const form = readFileSync(new URL(template, forms), 'utf8')
  for (const [name, value] of Object.entries(fields)) {
    expect(searchParams.get(name)).toBe(value)
    expect(form).toContain(`id: ${name}\n`)
  }
}

test('a report fills in the form', () => {
  const { href, short } = linkOf(report)
  expect(short).toBe(true)
  filled(href, 'problem.yml', report)
})

test('so does a wish for better words', () => {
  const about = { language: '简体中文 (zh-CN)', page: 'Hanoi', version: report.version }
  filled(wordsLinkOf(about), 'words.yml', about)
})

test('and so does an idea', () => {
  const about = { page: 'Hanoi', version: report.version }
  filled(ideaLinkOf(about), 'idea.yml', about)
})

test('every form asks to search first', () => {
  const names = readdirSync(forms).filter((name) => name !== 'config.yml')
  expect(names).toHaveLength(3)
  for (const name of names) {
    const form = readFileSync(new URL(name, forms), 'utf8')
    expect(form, name).toMatch(/id: searched\n[^]*?required: true/)
  }
})

test.each([true, false])(
  'reporting after a crash closes its storage connection, read succeeds %s',
  async (ok) => {
    const close = vi.fn()
    const read = async () => {
      if (!ok) throw new Error('unavailable')
      return 'a game'
    }
    const opened = vi
      .spyOn(Storage, 'open')
      .mockResolvedValue({ read, close } as unknown as Storage)
    try {
      const save = await saveOf({ name: 'crashed', reason: 'test' })
      expect(Boolean(save)).toBe(ok)
      expect(close).toHaveBeenCalledOnce()
    } finally {
      opened.mockRestore()
    }
  },
)

test('a save that is too long for a link is left out', () => {
  const { href, short } = linkOf({ ...report, save: 'x'.repeat(9000) })
  expect(short).toBe(false)
  expect(href.length).toBeLessThan(400)
})
