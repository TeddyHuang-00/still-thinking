import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Happening, Moment } from '../../cast/moments'
import en, { type Exchange } from '../../text/en/studio'
import type { Message } from './audience.svelte'

const host = vi.hoisted(() => ({
  talk: 'usual',
  onmoment: new Set<(what: Happening) => void>(),
  hear(what: Happening) {
    for (const tell of host.onmoment) tell(what)
  },
  answer: vi.fn(() => true),
}))
vi.mock('../../cast/host.svelte', () => ({ host }))
vi.mock('../hosted/chosen', () => ({ itsName: () => 'Whale' }))

/** The same dice every time, but others for every seed */
function dice(seed: number) {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31
    return state / 2 ** 31
  }
}

let audience: (typeof import('./audience.svelte'))['audience']
let every: Message[]

/** Lets time pass, and remembers whatever has been written, even if it is gone by now. */
function watch(seconds: number) {
  for (let time = 0; time < seconds * 10; time++) {
    vi.advanceTimersByTime(100)
    for (const it of audience.messages) if (!every.some(({ id }) => id === it.id)) every.push(it)
  }
  return every
}
const said = (who?: number) =>
  every.flatMap((it) => ('who' in it && (who === undefined || it.who === who) ? [it.words] : []))

async function open(seed: number, words = en) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  vi.spyOn(Math, 'random').mockImplementation(dice(seed))
  vi.stubGlobal('document', { hidden: false })
  vi.resetModules()
  const { setStudio } = await import('../../text/studio')
  setStudio(words)
  ;({ audience } = await import('./audience.svelte'))
  every = []
  return audience.listen(() => 'progress', 'whale')
}

beforeEach(() => {
  host.talk = 'usual'
  host.onmoment.clear()
  host.answer.mockClear().mockReturnValue(true)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const talk: Exchange = [
  ({ one }) => `I am ${one}`,
  'who asked',
  ['third', 'nobody'],
  ['mod', ({ other }) => `be nice, ${other}`],
  ['bot', ({ host }) => `this is about ${host}`],
  ['host', 'Is it?', 'hello'],
  ['notice', 'It is'],
  'told you',
]

test.each([1, 2, 3, 4, 5, 6, 7, 8])('they talk to each other in order, %d', async (seed) => {
  await open(seed, { ...en, chatter: [['hi', 'hey'], talk], arrivals: [['new', 'hi']], polls: [] })
  watch(300)
  const from = every.findIndex((it) => 'who' in it && it.words.startsWith('I am'))
  const [first] = [every[from] as Extract<Message, { who: number }>]
  const plain = (words: string) => words.replace(/^@\S+ /, '')
  const steps = every.slice(from).filter((it) => !('who' in it) || !isAside(it.words))
  const names = (who: number) => `Whale_${String(who).padStart(2, '0')}`
  const [asked, answered, third, mod, bot, notice, last] = steps
  expect(asked).toMatchObject({ words: `I am ${names(first.who)}` })
  if (!answered || !third || !mod || !bot || !last) throw new Error('Somebody is missing')
  if (!('who' in answered) || !('who' in third) || !('who' in last)) throw new Error('Not said')
  expect(plain(answered.words)).toBe('who asked')
  expect(plain(third.words)).toBe('nobody')
  expect(new Set([first.who, answered.who, third.who]).size).toBe(3)
  expect(mod).toMatchObject({ who: 2, rank: 'mod', words: `be nice, ${names(answered.who)}` })
  expect(bot).toMatchObject({ who: 1, rank: 'bot', words: 'this is about Whale' })
  expect(host.answer).toHaveBeenCalledWith('Is it?', 'hello')
  expect(notice).toMatchObject({ notice: 'It is' })
  expect(plain(last.words)).toBe('told you')
  expect(last.who).toBe(first.who)
})

const isAside = (words: string) => en.asides.includes(words)

test('the bot can report wins before the player opens the log', async () => {
  const command: Exchange = ['!boards', ['bot', ({ boards }) => `Solved ${boards}`]]
  const stop = await open(11, { ...en, chatter: [['hi', 'hey'], command], polls: [] })
  const { engine } = await import('../../engine/client.svelte')
  engine.view = { solved: [2, 5] } as typeof engine.view
  watch(120)
  expect(said(1)).toContain('Solved 7')
  engine.view = { solved: [3, 5] } as typeof engine.view
  watch(120)
  expect(said(1)).toContain('Solved 8')
  stop()
})

test('the viewer interrupted by the moderator gets to finish their sentence', async () => {
  const exchange: Exchange = ['the answer is', ['mod', 'no spoilers'], 'I was going to say 7']
  await open(4, { ...en, chatter: [['hi', 'hey'], exchange], arrivals: [exchange], polls: [] })
  watch(90)
  const spoken = every.filter((it) => 'who' in it && !isAside(it.words))
  const index = spoken.findIndex((it) => 'words' in it && it.words === 'the answer is')
  const start = spoken[index]
  if (!start || !('who' in start)) throw new Error('No conversation')
  expect(spoken[index + 1]).toMatchObject({ rank: 'mod' })
  expect(spoken[index + 2]).toMatchObject({ who: start.who, words: 'I was going to say 7' })
})

test('the two people in the opening exchange have distinct names', async () => {
  await open(1, { ...en, chatter: [['hi', 'hey']], polls: [] })
  for (let n = 0; n < 100; n++) {
    audience.listen(() => 'progress', String(n))
    const [, a, b] = audience.messages
    if (!a || !b || !('who' in a && 'who' in b)) throw new Error('Missing greeting')
    expect(a.who).not.toBe(b.who)
  }
})

test('whoever is interrupted says whom they mean', async () => {
  await open(3, { ...en, chatter: [['one', 'two', 'three']], arrivals: [['new', 'hi']], polls: [] })
  watch(900)
  let after = 0
  for (const [at, it] of every.entries()) {
    const before = every[at - 1]
    const early = every[at - 2]
    if (!('who' in it) || !it.words.startsWith('@')) continue
    after++
    expect(before && 'who' in before && isAside(before.words)).toBe(true)
    expect(early && 'who' in early && it.words.startsWith(`@Whale_${two(early.who)} `)).toBe(true)
  }
  expect(after).toBeGreaterThan(3)
})
const two = (who: number) => String(who).padStart(2, '0')

test('without an answer of the host, nobody goes on as if there was one', async () => {
  host.answer.mockReturnValue(false)
  const wave: Exchange = [['host', 'Hi', 'hello'], 'that was for me']
  await open(2, { ...en, chatter: [['hi', 'hey'], wave], arrivals: [['new', 'hi']], polls: [] })
  watch(300)
  expect(host.answer).toHaveBeenCalled()
  expect(said()).not.toContain('that was for me')
})

test('newcomers are announced, and marked as new', async () => {
  await open(4, { ...en, polls: [] })
  watch(900)
  const names = every.flatMap((it) => ('notice' in it ? [it.notice] : []))
  const fresh = every.filter((it) => 'who' in it && it.rank === 'fresh')
  expect(fresh.length).toBeGreaterThan(0)
  for (const it of fresh)
    if ('who' in it) expect(names).toContain(en.joined(`Whale_${two(it.who)}`))
})

test('many are excited about something rare, but not about every board', async () => {
  await open(5, { ...en, polls: [], echoes: { record: [['WHAT']], win: [['yay']] } })
  const echoed = (moment: Moment) => {
    const way = moment === 'win' ? 'yay' : 'WHAT'
    return said().filter((words) => words === way).length
  }
  host.hear({ moment: 'record' })
  watch(4)
  expect(echoed('record')).toBeGreaterThan(0)
  // Copilots win all the time.
  let crowds = 0
  for (let at = 0; at < 20; at++) {
    const before = echoed('win')
    host.hear({ moment: 'win' })
    watch(3)
    if (echoed('win') > before) crowds++
  }
  expect(crowds).toBeGreaterThan(0)
  expect(crowds).toBeLessThanOrEqual(2)
})

test('what the player does is written in the chat, and the host hears of it', async () => {
  await open(6, { ...en, polls: [] })
  const heard = vi.spyOn(host, 'hear')
  audience.write('cheer', 'Nice one')
  audience.write('cheer', 'Nice one')
  expect(audience.messages.at(-1)).not.toMatchObject({ who: 0, times: 2 })
  expect(audience.messages.filter((it) => 'who' in it && it.who === 0)).toHaveLength(2)
  audience.write('cheer', 'Nice one')
  audience.write('cheer', 'Nice one')
  expect(audience.messages.at(-1)).toMatchObject({ who: 0, words: 'Nice one', times: 3 })
  expect(heard).toHaveBeenCalledTimes(4)
  expect(heard).toHaveBeenCalledWith({ moment: 'cheer' })
})

test('nobody writes once the window is closed, and only the last window counts', async () => {
  const first = await open(7)
  const second = audience.listen(() => 'progress', 'whale')
  // The one that leaves is still there when the next one comes.
  first()
  const before = audience.messages.length
  watch(60)
  expect(every.length).toBeGreaterThan(before)
  second()
  const { messages } = audience
  watch(600)
  expect(audience.messages).toBe(messages)
  expect(audience.poll.asked).toBeUndefined()
  expect(host.onmoment.size).toBe(0)
})

test('another host has another audience', async () => {
  await open(8)
  audience.write('cheer', 'Nice one')
  audience.listen(() => 'progress', 'whale')
  expect(audience.messages.some((it) => 'who' in it && it.who === 0)).toBe(true)
  audience.listen(() => 'progress', 'claudia')
  expect(audience.messages.some((it) => 'who' in it && it.who === 0)).toBe(false)
  expect(audience.messages.length).toBeGreaterThan(1)
})

test('a quiet audience writes less, but not nothing', async () => {
  await open(9, { ...en, polls: [] })
  const usual = watch(600).length
  host.talk = 'quiet'
  await open(9, { ...en, polls: [] })
  const quiet = watch(600).length
  expect(quiet).toBeLessThan(usual / 2)
  expect(quiet).toBeGreaterThan(10)
})

test('a poll is asked now and then, and the player has one vote', async () => {
  await open(10)
  const { poll } = audience
  for (let time = 0; time < 700 && !poll.asked; time++) watch(1)
  expect(poll.asked).toBeDefined()
  const after = poll.asked!.after
  poll.vote(1)
  poll.vote(0)
  expect(poll.mine).toBe(1)
  expect(poll.votes).toEqual([0, 1])
  for (let time = 0; time < 31; time++) {
    watch(1)
    expect(poll.shares[0] + poll.shares[1]).toBe(100)
  }
  expect(poll.total).toBeGreaterThan(5)
  watch(2)
  expect(poll.over).toBe(true)
  const { total, winner } = poll
  expect(poll.votes[winner]).toBe(Math.max(...poll.votes))
  poll.vote(0)
  watch(3)
  expect(poll.total).toBe(total)
  expect(said()).toContain(after[winner])
  watch(10)
  expect(poll.asked).toBeUndefined()
})
