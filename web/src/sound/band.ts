/** Plays the music bar after bar, and every sound effect. Fetched when first needed. */
import { games, isGame } from '../engine/games'
import type { View } from '../engine/protocol'
import { Chip, type Blip, type Wave } from './chip'
import { around, onBoard, type Cue } from './cues'
import { effects, inKey, type Effect } from './effects'
import {
  arriving,
  bridge,
  BRIDGE,
  compose,
  ease,
  harmonyAt,
  leaving,
  partOf,
  swing,
  tempo,
} from './music'
import type { Note, Scene, Voice } from './music'
import { keyOf } from './scale'
import { PART, STEPS, type Page } from './score'

/** How often to look for notes that are due, and how far ahead. Timers come late. */
const LOOK_EVERY_MS = 60
const AHEAD = 0.3
/** The same in the background, where browsers let timers run only once a second. */
const FAR_AHEAD = 2.5
/** The same sound isn't heard again sooner than this. */
const APART = 0.035
/** More of these at once would only be noise. */
const MOST = 10
/** How loud both are at most. The whole band together fits in without being held back. */
export const MOST_MUSIC = 0.45
export const MOST_EFFECTS = 0.75
const CURVE = 1.25
/** What happens by itself stays in the background. */
const ALONE = 0.4
/** What happens this soon after a move of the player is their doing. */
const BY_HAND_MS = 250
/** A snake goes on for a while before its copilot steers. */
const BY_HAND_SNAKE_MS = 2000
/** How much of the way to another tempo the music goes with every sixteenth. */
const GLIDE = 0.12
/** Seconds on a page before the music follows. Whoever only looks in doesn't change the tune. */
const STAYS = 1.5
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
  tom: [{ wave: 'triangle', lasts: 0.11, pitch: 57, to: 45, holds: 0.4 }],
  hat: [{ wave: 'noise', lasts: 0.018, pitch: 121, holds: 0.2 }],
  crash: [{ wave: 'noise', lasts: 0.55, pitch: 112, to: 104, holds: 0.15 }],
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
export function perform(note: Note, at: number, sixteenth: number): Blip[] {
  const { voice, loud, pitch, steps, above = [0] } = note
  const kit = drums[voice]
  if (voice === 'tom') return kit!.map((blip) => ({ ...blip, at, loud, pitch, to: pitch - 12 }))
  if (kit) return kit.map((blip) => ({ ...blip, at, loud }))
  const wave = note.wave ?? waves[voice] ?? 'quarter'
  return above.map((halftones) => ({
    wave,
    at,
    // Short notes are plucked, long ones sung.
    lasts: steps * sixteenth * (steps <= 1 ? 0.7 : 0.9),
    pitch: pitch + halftones,
    loud: (loud * (voice === 'lead' && wave === 'triangle' ? 0.62 : 1)) / Math.sqrt(above.length),
    holds: voice === 'bass' ? 0.75 : voice === 'chord' ? 0.5 : steps >= 4 ? 0.5 : 0.4,
    trembles: voice === 'lead' || voice === 'harmony',
  }))
}

/** Seconds that a sixteenth takes. */
const paceOf = (scene: Scene) => 60 / tempo(scene) / 4

export class Band {
  readonly #chip: Chip
  readonly #seed = Math.floor(Math.random() * 2 ** 32)
  /** What the player is looking at. */
  #viewed: Scene
  /** What the band plays for, which may still be the page before. */
  #scene: Scene
  /** When the music may follow to another page. */
  #turnAt = 0
  /** How many games the band plays for. New voices wait for the next part. */
  #games = 0
  #bar = 0
  /** Where to go on with the music of each page. */
  readonly #left = new Map<Page, number>()
  /** The sixteenth of the bar. Below zero, it is one of the bridge that leads there. */
  #step = 0
  /** Sixteenths since the tune began, or was taken up again. */
  #since = 0
  /** Seconds that a sixteenth takes. Changes little by little. */
  #pace: number
  /** The same when the last bridge began. */
  #from: number
  /** When the next sixteenth begins. */
  #nextAt = 0
  #ahead = AHEAD
  /** What is still to come, counted in sixteenths from now. */
  #due: Note[] = []
  #timer?: ReturnType<typeof setInterval>
  /** The band is silent until then. */
  #hushed = 0
  readonly #heard = new Map<Effect, number>()
  #sounding: number[] = []

  constructor(context: AudioContext, scene: Scene) {
    this.#chip = new Chip(context)
    this.#viewed = this.#scene = scene
    this.#from = this.#pace = paceOf(scene)
    this.#chip.soften(scene.calm)
  }

  get #now() {
    return this.#chip.context.currentTime
  }

  volume(music: number, effects: number) {
    // Ears hear steps of the same size when each one multiplies.
    this.#chip.music.gain.setTargetAtTime(MOST_MUSIC * music ** CURVE, this.#now, 0.05)
    this.#chip.effects.gain.setTargetAtTime(MOST_EFFECTS * effects ** CURVE, this.#now, 0.02)
    if (music > 0) this.#start()
    else this.#stop()
  }

  /** Fades everything out before the clock stops, or in again. */
  fade(out: boolean) {
    this.#chip.fade(out)
  }

  /** Prepares for less attention from the browser, or for being looked at again. */
  leave(hidden: boolean) {
    this.#ahead = hidden ? FAR_AHEAD : AHEAD
    // The timer may already be late.
    if (hidden && this.#timer) this.#look()
  }

  follow(scene: Scene) {
    const { page, calm } = this.#viewed
    this.#viewed = scene
    if (scene.calm !== calm) this.#chip.soften(scene.calm)
    if (scene.page !== page) this.#turnAt = this.#now + STAYS
    // Until the music follows, the tune goes on as it was.
    if (scene.page === this.#scene.page || !this.#timer) this.#scene = scene
    else this.#scene = { ...this.#scene, calm: scene.calm }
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
    const { page } = this.#viewed
    if (page === 'progress') return
    const copilot = after.offers.some(
      ({ upgrade, level }) => upgrade === `${page}Helper` && level > 0,
    )
    const byHand =
      !(isGame(page) ? copilot && after.helping[games.indexOf(page)] : after[page]?.alone) ||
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
    const plays = this.#timer && this.#step >= 0
    const chord = plays ? harmonyAt(this.#scene, this.#bar, this.#step, this.#seed) : []
    const blips = inKey(effects[effect](size), keyOf(this.#scene.generation), chord)
    this.#sounding.push(at + Math.max(...blips.map(({ at, lasts }) => at + lasts)))
    for (const blip of blips) {
      this.#chip.play({ ...blip, at: at + blip.at, loud: blip.loud * loud }, this.#chip.effects)
    }
  }

  /** A copilot plays along, in time with the music and once in a beat at most. */
  #join({ effect, size }: Cue) {
    // Right after the background, the music is further ahead than anybody would wait.
    const early = this.#nextAt - this.#now > 2 * AHEAD
    if (!this.#timer || early) return this.#alone(effect, size, this.#now)
    const left = this.#step & 1
    this.#alone(effect, size, Math.max(this.#now, this.#nextAt + left * this.#pace))
  }

  #lastAlone = 0

  #alone(effect: Effect, size: number, at: number) {
    if (at - this.#lastAlone < this.#pace * 1.9) return
    this.#lastAlone = at
    this.play(effect, size, ALONE, at)
  }

  #start() {
    if (this.#timer) return
    this.#scene = this.#viewed
    this.#begin()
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
    while (this.#nextAt < this.#now + this.#ahead) this.#sixteenthOf()
  }

  /** Goes to where the tune of the page was left, but always to the start of a part. */
  #begin() {
    const { page } = this.#scene
    let part = Math.round((this.#left.get(page) ?? 0) / PART)
    // Whoever comes in wants to hear the tune.
    while (partOf(page, this.#seed, part).part === 'rest') part++
    this.#bar = part * PART
    this.#step = 0
    this.#due = []
    this.#games = this.#scene.games
    this.#since = 0
  }

  /** Leaves the tune in the middle of a bar at the earliest, over a bridge to the other one. */
  #turn() {
    const old = leaving(this.#due)
    this.#left.set(this.#scene.page, this.#bar)
    this.#scene = this.#viewed
    this.#begin()
    this.#step = -BRIDGE
    this.#from = this.#pace
    this.#due = [...old, ...bridge(this.#scene, this.#bar, this.#seed)]
    const beat = 2 * (this.#from + paceOf(this.#scene))
    this.#chip.veil(this.#nextAt, this.#nextAt + 3 * beat)
  }

  /** Somewhere between the old tempo and the new one. */
  #glide() {
    const goal = paceOf(this.#scene)
    if (this.#step >= 0) this.#pace += (goal - this.#pace) * GLIDE
    else this.#pace = ease(this.#from, goal, 1 + this.#step / BRIDGE)
  }

  #sixteenthOf() {
    if (this.#nextAt < this.#hushed) {
      this.#nextAt = this.#hushed
      this.#scene = this.#viewed
      this.#begin()
      return
    }
    if (this.#step === 0) {
      if (this.#bar % PART === 0) this.#games = this.#scene.games
      const scene = { ...this.#scene, games: this.#games }
      this.#due.push(...compose(scene, this.#bar, this.#seed))
    }

    const waits = this.#viewed.page !== this.#scene.page && this.#nextAt >= this.#turnAt
    if (waits && this.#step >= 0 && this.#step % (STEPS / 2) === 0) this.#turn()

    this.#glide()
    const late = this.#step & 1 ? swing(this.#scene) * this.#pace : 0
    for (const note of this.#due) {
      if (note.step !== 0) continue
      const loud = note.loud * (this.#step < 0 ? 1 : arriving(note.voice, this.#since))
      for (const blip of perform({ ...note, loud }, this.#nextAt + late, this.#pace)) {
        this.#chip.play(blip, this.#chip.music)
      }
    }
    this.#due = this.#due.flatMap((note) =>
      note.step === 0 ? [] : [{ ...note, step: note.step - 1 }],
    )
    this.#nextAt += this.#pace
    if (this.#step >= 0) this.#since++
    if (++this.#step < STEPS) return
    this.#step = 0
    this.#bar++
  }
}
