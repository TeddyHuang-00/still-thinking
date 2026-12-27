/**
 * Arranges the tunes of `score.ts`, one bar at a time. The band grows with the game, no
 * verse is played twice in the same way, and a bridge leads from one page to the next.
 * The same seed gives the same music again.
 */
import type { Wave } from './chip'
import { keyOf } from './scale'
import { PART, pieces, STEPS, type Chord, type Page, type Section, type Tone } from './score'

/** All that the music knows of the game. */
export interface Scene {
  page: Page
  /** How many games are open. Each brings another voice. */
  games: number
  /** How many agents work on this page. Each plays a note of the pattern behind the tune. */
  agents: number
  generation: number
  turbo: boolean
  /** Whether the player has touched nothing for a while. */
  calm: boolean
}

const voices = [
  'lead',
  'echo',
  'harmony',
  'answer',
  'pattern',
  'chord',
  'bass',
  'kick',
  'snare',
  'tom',
  'hat',
  'crash',
] as const
export type Voice = (typeof voices)[number]

export interface Note {
  voice: Voice
  /** Sixteenths from the start of the bar. An echo may come after its end. */
  step: number
  steps: number
  /** A MIDI note. */
  pitch: number
  loud: number
  /** Something else than the usual wave of the voice. */
  wave?: Wave
  /** Halftones above the pitch, for a chord. */
  above?: number[]
}

type Random = () => number

/** A stream of numbers that depends on nothing but the words given. */
export function stream(...from: (string | number)[]): Random {
  let state = 2166136261
  for (const letter of from.join(' ')) {
    state = Math.imul(state ^ letter.charCodeAt(0), 16777619)
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

const pick = <Item>(items: readonly Item[], random: Random) =>
  items[Math.floor(random() * items.length)]!

// What comes after what

type Part = 'verse' | 'chorus' | 'rest'

/** Six parts of eight bars, by their first letters. The tune rests in one of them. */
const FORMS = ['vvcvrc', 'vcvrvc', 'vvccrv', 'vrvcvc'].map((form) =>
  Array.from(form, (letter) => ({ v: 'verse', c: 'chorus', r: 'rest' })[letter] as Part),
)
const FORM = 6

/** What is played in some part, and how often it has been heard since the last form. */
export function partOf(page: Page, seed: number, at: number): { part: Part; take: number } {
  const round = Math.floor(at / FORM)
  // Whoever is new hears the tune twice before anything else comes.
  const form = round === 0 ? FORMS[0]! : pick(FORMS, stream(seed, page, 'form', round))
  const part = form[at % FORM]!
  const before = form.slice(0, at % FORM).filter((other) => other === part).length
  return { part, take: before + (round > 0 ? 1 : 0) }
}

const sectionOf = (page: Page, part: Part): Section =>
  pieces[page][part === 'rest' ? 'verse' : part]

// Harmony

const mod = (value: number, by: number) => ((value % by) + by) % by

/** The chord that sounds at some step. */
const chordAt = (chords: Chord[], step: number) => chords.findLast((chord) => chord.step <= step)!

const namesOf = ({ root, above }: Chord) => [root, ...above.map((halftones) => root + halftones)]

const belongs = (pitch: number, chord: Chord) =>
  namesOf(chord).some((name) => mod(name - pitch, 12) === 0)

/** Every note of a chord from some pitch on. */
const spelled = (chord: Chord, from: number, to: number) =>
  Array.from({ length: to - from }, (_, at) => from + at).filter((pitch) => belongs(pitch, chord))

const WHITE = [0, 2, 4, 5, 7, 9, 11]
const isWhite = (pitch: number) => WHITE.includes(mod(pitch, 12))

/** The bass plays the root here, where small loudspeakers still follow. */
const LOW = 40
const rootOf = (chord: Chord) => LOW + mod(chord.root - LOW, 12)

/** A step below or above the next root, whichever is nearer to where the bass comes from. */
function towards(next: Chord, from: number): number {
  const goal = rootOf(next)
  const below = [1, 2].find((step) => isWhite(goal - step)) ?? 1
  const above = [2, 1].find((step) => isWhite(goal + step)) ?? 2
  return from < goal ? goal - below : goal + above
}

// Variations of the tune

/** Leaves what makes the tune: the first bar of each half, and its end. */
const isFixed = (bar: number) => bar === 0 || bar === 4 || bar === PART - 1

/** Plays a bar a little differently, as somebody would who knows it well. */
export function vary(tones: Tone[], chords: Chord[], random: Random): Tone[] {
  const played: Tone[] = []
  for (const [index, tone] of tones.entries()) {
    const next = tones[index + 1]
    const follows = next && next.step === tone.step + tone.steps
    const apart = next ? next.pitch - tone.pitch : 0
    const between = tone.pitch + Math.sign(apart) * (isWhite(tone.pitch + Math.sign(apart)) ? 1 : 2)
    if (follows && tone.steps >= 2 && [3, 4].includes(Math.abs(apart)) && random() < 0.45) {
      // Walks over the note in between.
      played.push({ ...tone, steps: tone.steps - 1 })
      played.push({ step: next.step - 1, steps: 1, pitch: between })
    } else if (tone.steps >= 5 && random() < 0.5) {
      // Turns around the next note of the chord above.
      const chord = chordAt(chords, tone.step)
      const above = spelled(chord, tone.pitch + 1, tone.pitch + 6)[0]
      if (above === undefined) played.push(tone)
      else {
        played.push({ ...tone, steps: 3 })
        played.push({ step: tone.step + 3, steps: 1, pitch: above })
        played.push({ step: tone.step + 4, steps: tone.steps - 4, pitch: tone.pitch })
      }
    } else played.push(tone)
  }
  return played
}

/** The tune for somebody who has fallen asleep: only the notes that carry it. */
const slowed = (tones: Tone[]): Tone[] =>
  tones
    .filter(({ step, steps }) => step % 8 === 0 || steps >= 6)
    .map((tone, index, left) => ({
      ...tone,
      steps: (left[index + 1]?.step ?? STEPS) - tone.step,
    }))

// The band

/** Where agents come in. The first ones fill the gaps that a tune leaves. */
const PLACES = [4, 12, 8, 0, 6, 14, 2, 10, 3, 11, 7, 15, 1, 9, 5, 13]

/** Notes that agents play in a bar. Beyond eight of them, it takes ever more for another. */
export const crowd = (agents: number) =>
  agents <= 8 ? agents : Math.min(STEPS, 8 + Math.floor(3 * Math.log2(agents / 8)))

/** Beats in a minute. */
export const tempo = ({ page, turbo }: Scene) => pieces[page].tempo * (turbo ? 1.15 : 1)

/** How much later every other sixteenth comes. Only some generations swing. */
export const swing = ({ generation }: Scene) => (generation % 2 === 0 ? 0.22 : 0)

/** Where something sounds in a bar. Rhythms may be longer than that. */
const hits = (rhythm: string, bar: number) => {
  const from = (bar * STEPS) % rhythm.length
  return Array.from(rhythm.slice(from, from + STEPS)).flatMap((sign, step) =>
    sign === '.' ? [] : [{ sign, step }],
  )
}

/** What leads from one part into the next, for whoever sits at the drums. */
const FILLS: Record<'snare' | 'tom', string>[] = [
  { snare: '............xxxx', tom: '................' },
  { snare: '........x.x.....', tom: '............xxxx' },
  { snare: '..........x..x..', tom: '...........x..xx' },
]

/** The chord at some step of a bar, in the key of the scene. */
export function harmonyAt(scene: Scene, bar: number, step: number, seed: number): number[] {
  const { part } = partOf(scene.page, seed, Math.floor(bar / PART))
  const { chords } = sectionOf(scene.page, part).bars[bar % PART]!
  const key = keyOf(scene.generation)
  return namesOf(chordAt(chords, step)).map((name) => mod(name + key, 12))
}

/** All notes of a bar. */
export function compose(scene: Scene, bar: number, seed: number): Note[] {
  const { page, games, agents, turbo, calm } = scene
  const piece = pieces[page]
  const key = keyOf(scene.generation)
  const { part, take } = partOf(page, seed, Math.floor(bar / PART))
  const section = sectionOf(page, part)
  const at = bar % PART
  const { tones: written, chords } = section.bars[at]!
  const after =
    at < PART - 1
      ? section.bars[at + 1]!
      : sectionOf(page, partOf(page, seed, Math.floor(bar / PART) + 1).part).bars[0]!
  const last = at === PART - 1
  const random = stream(seed, page, 'bar', bar)

  const notes: Note[] = []
  const add = (voice: Voice, step: number, steps: number, pitch: number, loud: number, more = {}) =>
    notes.push({ voice, step, steps, pitch: pitch + key, loud, ...more })
  const beat = (voice: Voice, step: number, loud: number, pitch = 0) =>
    notes.push({ voice, step, steps: 1, pitch, loud })

  // The tune
  let tones = written
  if (calm) tones = last ? written : slowed(written)
  else if (take > 0 && !isFixed(at)) tones = vary(written, chords, random)
  // It rests now and then, but for the three notes that come before every verse.
  if (part === 'rest') tones = last ? written.slice(-3) : []

  const second = games >= 2 && !calm && !(piece.solo && part !== 'chorus')
  for (const { step, steps, pitch } of tones) {
    const chord = chordAt(chords, step)
    const weight = step % 8 === 0 ? 0.08 : step % 4 === 0 ? 0.03 : 0
    // Tunes grow louder as they climb.
    const loud = (0.62 + weight + (pitch - 72) / 110) * (calm ? 0.6 : 1)
    add('lead', step, steps, pitch, loud, { wave: section.wave })
    // An echo, as from a large hall, that keeps out of the way of the next chord
    const late = piece.tempo > 110 ? 2 : 3
    const over = step + late >= STEPS ? after.chords[0]! : chordAt(chords, step + late)
    if (belongs(pitch, over)) add('echo', step + late, Math.min(steps, 3), pitch, loud * 0.3)
    // A second voice joins when the tune is known already.
    if (second && steps >= 2 && (part === 'chorus' || take > 0 || at >= 4)) {
      const under = spelled(chord, pitch - 9, pitch - 2).at(-1)
      if (under !== undefined) add('harmony', step, steps, under, loud * 0.42)
    }
  }

  // Somebody answers when the tune holds its breath.
  if (part === 'rest' && at === 4 && games >= 2) {
    for (const { step, steps, pitch } of written) add('answer', step, steps, pitch, 0.24)
  }
  const pause = tones.find(({ step, steps }) => steps >= 6 && step + steps >= 12)
  if (games >= 5 && pause && !calm && !last && random() < 0.7) {
    const from = pause.step + 3
    const scale = spelled(chordAt(chords, from), pause.pitch + 3, pause.pitch + 16)
    for (const [index, pitch] of scale.slice(0, 3).entries()) {
      if (from + index < STEPS) add('answer', from + index, 1, pitch, 0.22)
    }
  }

  // Every agent plays along.
  const places = PLACES.slice(0, turbo ? STEPS : crowd(agents)).sort((a, b) => a - b)
  for (const [index, step] of places.entries()) {
    const chord = spelled(chordAt(chords, step), 53, 69)
    const pitch = chord[piece.figure[index % piece.figure.length]! % chord.length]!
    add('pattern', step, 1, pitch, (step % 4 === 0 ? 0.44 : 0.34) * (calm ? 0.7 : 1))
  }

  // Chords, with their notes spread wide
  if (games >= 5) {
    const rhythm = calm ? [{ step: 0 }] : hits(piece.chords, bar)
    for (const [index, { step }] of rhythm.entries()) {
      const end = rhythm[index + 1]?.step ?? STEPS
      const [root, third, fifth] = spelled(chordAt(chords, step), 53, 80)
      const above = [0, fifth! - root!, third! + 12 - root!]
      const long = piece.long || calm
      add('chord', step, long ? end - step : 2, root!, long ? 0.15 : 0.2, { above })
    }
  }

  // The bass holds long notes until there are drums.
  const drums = games >= 4 && !calm
  const rhythm = drums ? piece.bass : games >= 3 && !calm ? 'r.....r.5.....>.' : 'r.......5.....>.'
  const played = hits(rhythm, bar)
  for (const [index, { sign, step }] of played.entries()) {
    const chord = chordAt(chords, step)
    const low = rootOf(chord)
    const next = after.chords[0]!
    const pitch = {
      r: low,
      5: low + chord.above[1]!,
      8: low + 12,
      '>': next.root === chord.root ? low + chord.above[1]! : towards(next, low),
    }[sign]!
    const end = played[index + 1]?.step ?? STEPS
    // Short notes give the rhythm its edge.
    const steps = drums ? Math.min(3, end - step) : end - step
    add('bass', step, steps, pitch, step === 0 ? 0.6 : sign === '>' ? 0.45 : 0.52)
  }

  // Drums
  if (drums) {
    const fill = last ? pick(FILLS, random) : undefined
    const quiet = fill ? 8 : STEPS
    const kick = turbo ? 'x...x...x...x...' : piece.kick
    for (const { step } of hits(kick, bar)) if (step < quiet) beat('kick', step, 0.5)
    if (part !== 'rest' || at >= 4) {
      const soft = piece.snare.length > STEPS || piece.tempo < 90
      for (const { step } of hits(piece.snare, bar)) {
        if (step < quiet) beat('snare', step, soft ? 0.28 : 0.42)
      }
    }
    if (fill) {
      for (const { step } of hits(fill.snare, 0)) beat('snare', step, 0.2 + step / 60)
      for (const [index, { step }] of hits(fill.tom, 0).entries()) {
        beat('tom', step, 0.6, 57 - 3 * index)
      }
    }
    if (at === 0 && bar > 0 && games >= 6) beat('crash', 0, 0.4)
  }
  if (games >= 3 && !calm) {
    const every = turbo ? 1 : drums ? 2 : 4
    for (let step = every === 4 ? 2 : 0; step < STEPS; step += every) {
      beat('hat', step, step % 4 === 2 ? 0.32 : step % 2 === 1 ? 0.12 : 0.17)
    }
  }
  return notes
}

/** Sixteenths that a bridge lasts, from one page to the next. */
export const BRIDGE = 16
const HALF = BRIDGE / 2

/** Somewhere between two numbers. It sets off slowly, and arrives slowly. */
export const ease = (from: number, to: number, share: number) =>
  from + (to - from) * share * share * (3 - 2 * share)

/** What the old tune still had to say, more quietly with every note. */
export const leaving = (notes: Note[]): Note[] =>
  notes
    .filter(({ step }) => step < HALF)
    .map((note) => ({
      ...note,
      steps: Math.min(note.steps, HALF + 2 - note.step),
      loud: note.loud * ease(0.9, 0.3, note.step / HALF),
    }))

/** How loud a voice is some sixteenths after a bridge. The tune comes first, and the band after it. */
export function arriving(voice: Voice, since: number): number {
  if (voice === 'lead') return 1
  const [from, over] = voice === 'bass' || voice === 'chord' ? [0.7, STEPS] : [0.25, 2 * STEPS]
  return ease(from, 1, Math.min(1, since / over))
}

/**
 * Leads into the tune of another page. While the old one leaves, a chord swells that wants to go
 * where the new one begins, and a run climbs up to its first note.
 */
export function bridge(scene: Scene, bar: number, seed: number): Note[] {
  const { page, games, generation } = scene
  const key = keyOf(generation)
  const { part } = partOf(page, seed, Math.floor(bar / PART))
  const { tones, chords } = sectionOf(page, part).bars[0]!
  const goal = tones[0]!.pitch
  const dominant: Chord = { root: mod(chords[0]!.root + 7, 12), above: [4, 7, 10], step: 0 }
  const run = Array.from({ length: 12 }, (_, at) => goal - 1 - at)
    .filter((pitch) => isWhite(pitch))
    .slice(0, 4)
    .reverse()
  const notes: Note[] = run.map((pitch, at) => ({
    voice: 'answer',
    step: HALF + at * 2,
    steps: 2,
    pitch: pitch + key,
    loud: 0.24 + at * 0.07,
  }))
  // Soft and round, whatever the two tunes are made of
  const [root, third, fifth] = spelled(dominant, 53, 80)
  const above = [0, fifth! - root!, third! + 12 - root!]
  for (const [step, steps, loud] of [
    [HALF, 4, 0.16],
    [HALF + 4, 4, 0.24],
  ] as const) {
    notes.push({ voice: 'chord', step, steps, pitch: root! + key, loud, above, wave: 'triangle' })
  }
  for (const [step, steps, pitch] of [
    [HALF, 6, rootOf(dominant)],
    [HALF + 6, 2, towards(chords[0]!, rootOf(dominant))],
  ] as const) {
    notes.push({ voice: 'bass', step, steps, pitch: pitch + key, loud: 0.45 })
  }
  // Somebody keeps the time, and hands it over.
  if (games >= 3) {
    for (let step = 2; step < BRIDGE; step += 4) {
      notes.push({ voice: 'hat', step, steps: 1, pitch: 0, loud: 0.2 })
    }
  }
  if (games >= 4) {
    for (const [at, step] of [12, 14, 15].entries()) {
      notes.push({ voice: 'tom', step, steps: 1, pitch: 54 - 3 * at, loud: 0.26 + at * 0.06 })
    }
  }
  return notes
}
