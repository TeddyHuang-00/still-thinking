import { expect, test } from 'vitest'
import type { Line, Scene, StudioWords } from '../../text/en/studio'
import { onlyEmotes, partsOf } from './emotes'

const languages = Object.entries(
  import.meta.glob<StudioWords>('../../text/*/studio.ts', { import: 'default', eager: true }),
)

test('small pictures stand where a message says so', () => {
  expect(partsOf('so :laugh: funny')).toEqual(['so ', { emote: 'laugh' }, ' funny'])
  expect(partsOf(':wow::wow:')).toEqual([{ emote: 'wow' }, { emote: 'wow' }])
  expect(partsOf('at 12:30:15')).toEqual(['at 12:30:15'])
  expect(partsOf(':nothing:')).toEqual([':nothing:'])
  expect(onlyEmotes(':wow::sign:')).toBe(true)
  expect(onlyEmotes('oh :wow:')).toBe(false)
})

const scene: Scene = {
  one: 'Whale_07',
  other: 'Whale_08',
  third: 'Whale_09',
  host: 'Whale',
  boards: '12',
  uptime: '3m',
  viewers: '4',
}
const read = (line: Line): string =>
  typeof line === 'string' ? line : typeof line === 'function' ? line(scene) : read(line[1])

test.each(languages)('everything in the chat can be shown, %s', (_, words) => {
  expect(languages).toHaveLength(7)
  const talks = [...words.chatter, ...words.arrivals, ...Object.values(words.boards).flat()]
  const all = [
    ...talks.flatMap((talk) => talk.map(read)),
    ...Object.values(words.echoes).flat(2),
    ...Object.values(words.shouts).flat(),
    ...words.asides,
    words.joined(scene.one),
  ]
  for (const one of all) {
    expect(one).not.toBe('')
    expect(one).not.toContain('undefined')
    // An emote that isn't known would be there in letters.
    const left = partsOf(one).filter((part) => typeof part === 'string')
    expect(left.join(' '), one).not.toMatch(/:[a-z]+:/)
  }
})
