/** Plays the music bar after bar, and every sound effect. Fetched when first needed. */
import { games } from '../engine/games'
import type { View } from '../engine/protocol'
import { Chip, type Blip, type Wave } from './chip'
import { around, onBoard, type Cue } from './cues'
import { effects, inKey, type Effect } from './effects'
import { compose, PIECE, STEPS, styles, swing, tempo } from './music'
import type { Note, Page, Scene, Voice } from './music'
import { keyOf } from './scale'

/** How often to look for notes that are due, and how far ahead. Timers come late. */
const LOOK_EVERY_MS = 60
const AHEAD = 0.18
/** The same sound isn't heard again sooner than this. */
const APART = 0.035
/** More of these at once would only be noise. */
const MOST = 10
/** What happens by itself stays in the background. */
const ALONE = 0.4
/** What happens this soon after a move of the player is their doing. */
const BY_HAND_MS = 250
/** A snake goes on for a while before its copilot steers. */
const BY_HAND_SNAKE_MS = 2000
/** The music stops for the greatest moments, and begins afresh. */
const HUSH: Partial<Record<Effect, number>> = { retrain: 2.2, handover: 3.7 }

const drums: Partial<Record<Voice, Omit<Blip, 'at' | 'loud'>[]>> = {
  kick: [
    { wave: 'triangle', lasts: 0.1, pitch: 58, to: 31, holds: 0.4 },
    { wave: 'noise', lasts: 0.008, pitch: 84 },
  ],
  snare: [
    { wave: 'noise', lasts: 0.09, pitch: 102, to: 92, holds: 0.2 },
    { wave: 'triangle', lasts: 0.05, pitch: 56, to: 48, holds: 0.2 },
  ],
  hat: [{ wave: 'noise', lasts: 0.018, pitch: 121, holds: 0.2 }],
}

const waves: Partial<Record<Voice, Wave>> = {
  echo: 'thin',
  harmony: 'quarter',
  answer: 'thin',
  pattern: 'thin',
  chord: 'thin',
  bass: 'triangle',
}

/** Turns a note into sounds for the chip. A sixteenth takes `sixteenth` seconds. */
export function perform(note: Note, scene: Scene, at: number, sixteenth: number): Blip[] {
  const { voice, loud, pitch, steps } = note
  const kit = drums[voice]
  if (kit) return kit.map((blip) => ({ ...blip, at, loud }))
  return [
    {
      wave: waves[voice] ?? styles[scene.page].wave,
      at,
      // Short notes are plucked, long ones sung.
      lasts: steps * sixteenth * (steps <= 1 ? 0.7 : 0.9),
      pitch,
      loud: loud * (voice === 'lead' && styles[scene.page].wave === 'triangle' ? 0.6 : 1),
      holds: voice === 'bass' ? 0.8 : steps >= 4 ? 0.55 : 0.4,
      trembles: voice === 'lead' || voice === 'harmony',
    },
  ]
}

export class Band {
  readonly #chip: Chip
  readonly #seed = Math.floor(Math.random() * 2 ** 32)
  #scene: Scene
  #bar = 0
  /** Where to go on with the music of each page. */
  readonly #left = new Map<Page, number>()
  #step = 0
  /** When the next sixteenth begins. */
  #nextAt = 0
  /** What is still to come, counted in sixteenths from now. */
  #due: Note[] = []
  #timer?: ReturnType<typeof setInterval>
  /** The band is silent until then. */
  #hushed = 0
  readonly #heard = new Map<Effect, number>()
  #sounding: number[] = []

  constructor(context: AudioContext, scene: Scene) {
    this.#chip = new Chip(context)
    this.#scene = scene
    this.#chip.soften(scene.calm)
  }

  get #now() {
    return this.#chip.context.currentTime
  }

  volume(music: number, effects: number) {
    // Ears hear steps of the same size when each one multiplies.
    this.#chip.music.gain.setTargetAtTime(music ** 2, this.#now, 0.05)
    this.#chip.effects.gain.setTargetAtTime(effects ** 2, this.#now, 0.02)
    if (music > 0) this.#start()
    else this.#stop()
  }

  follow(scene: Scene) {
    const { page, calm } = this.#scene
    this.#scene = scene
    if (scene.calm !== calm) this.#chip.soften(scene.calm)
    // Another page begins its own tune with the next beat.
    if (scene.page !== page) {
      if (this.#bar >= 0) this.#left.set(page, this.#bar)
      this.#bar = -1
    }
  }

  /**
   * Plays what can be heard of a change, `since` milliseconds after the last move of the
   * player. Only what the player did is loud.
   */
  hear(before: View, after: View, since: number) {
    const [event] = around(before, after)
    if (event) {
      this.play(event.effect, event.size)
      this.#hushed = Math.max(this.#hushed, this.#now + (HUSH[event.effect] ?? 0))
    }
    const { page } = this.#scene
    if (page === 'progress') return
    const copilot = after.offers.some(
      ({ upgrade, level }) => upgrade === `${page}Helper` && level > 0,
    )
    const byHand =
      !copilot ||
      !after.helping[games.indexOf(page)] ||
      since < (page === 'snake' ? BY_HAND_SNAKE_MS : BY_HAND_MS)
    for (const cue of onBoard(page, before, after)) {
      if (byHand) this.play(cue.effect, cue.size)
      else this.#join(cue)
    }
  }

  play(effect: Effect, size = 0, loud = 1, at = this.#now) {
    const last = this.#heard.get(effect) ?? -1
    if (at - last < APART) return
    this.#sounding = this.#sounding.filter((end) => end > at)
    if (this.#sounding.length >= MOST) return
    this.#heard.set(effect, at)
    const blips = inKey(effects[effect](size), keyOf(this.#scene.generation))
    this.#sounding.push(at + Math.max(...blips.map(({ at, lasts }) => at + lasts)))
    for (const blip of blips) {
      this.#chip.play({ ...blip, at: at + blip.at, loud: blip.loud * loud }, this.#chip.effects)
    }
  }

  /** A copilot plays along, in time with the music and once in a beat at most. */
  #join({ effect, size }: Cue) {
    if (!this.#timer) return this.#alone(effect, size, this.#now)
    const left = (2 - (this.#step % 2)) % 2
    this.#alone(effect, size, Math.max(this.#now, this.#nextAt + left * this.#sixteenth))
  }

  #lastAlone = 0

  #alone(effect: Effect, size: number, at: number) {
    if (at - this.#lastAlone < this.#sixteenth * 1.9) return
    this.#lastAlone = at
    this.play(effect, size, ALONE, at)
  }

  get #sixteenth() {
    return 60 / tempo(this.#scene) / 4
  }

  #start() {
    if (this.#timer) return
    this.#bar = -1
    this.#step = 0
    this.#due = []
    this.#nextAt = this.#now + 0.1
    this.#timer = setInterval(() => this.#look(), LOOK_EVERY_MS)
  }

  #stop() {
    clearInterval(this.#timer)
    this.#timer = undefined
  }

  #look() {
    // A page that was held up goes on from here, rather than hurry to catch up.
    if (this.#nextAt < this.#now) this.#nextAt = this.#now + 0.02
    while (this.#nextAt < this.#now + AHEAD) this.#sixteenthOf()
  }

  #sixteenthOf() {
    if (this.#bar < 0 && this.#step % 4 === 0) {
      // A piece that was hardly begun is heard from its start.
      const left = this.#left.get(this.#scene.page) ?? 0
      this.#bar = PIECE * Math.round(left / PIECE)
      this.#step = 0
      this.#due = []
    }
    if (this.#nextAt < this.#hushed) {
      this.#nextAt = this.#hushed
      this.#bar = -1
      this.#step = 0
      return
    }
    const scene = this.#scene
    if (this.#step === 0) this.#due.push(...compose(scene, this.#bar, this.#seed))

    const length = this.#sixteenth
    const late = this.#step % 2 === 1 ? swing(scene) * length : 0
    for (const note of this.#due) {
      if (note.step !== 0) continue
      for (const blip of perform(note, scene, this.#nextAt + late, length)) {
        this.#chip.play(blip, this.#chip.music)
      }
    }
    this.#due = this.#due.flatMap((note) =>
      note.step === 0 ? [] : [{ ...note, step: note.step - 1 }],
    )
    this.#nextAt += length
    this.#step = (this.#step + 1) % STEPS
    if (this.#step === 0 && this.#bar >= 0) this.#bar++
  }
}
