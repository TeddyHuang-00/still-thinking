/** Finds out what there is to hear, by comparing the game before and after. */
import { games } from '../engine/games'
import type { Play } from '../engine/games'
import type { View } from '../engine/protocol'
import type { Effect } from './effects'

export interface Cue {
  effect: Effect
  size: number
}

type Hear = (effect: Effect, size?: number) => void

const count = (cells: string, wanted: string) => {
  let found = 0
  for (const cell of cells) if (wanted.includes(cell)) found++
  return found
}

const OPEN = '012345678'
/** A new best tile is worth a tune from 64 on. */
const PROUD = 6
/** Tiles beyond this one, and wild ones, would hurt the ears. */
const HIGHEST = 15

/** Compares one board with what became of it. Nothing is said about new boards. */
type Listen<Desk> = (before: Desk, after: Desk, hear: Hear) => void

const listeners: { [Game in Play]: Listen<NonNullable<View[Game]>> } = {
  mines(before, after, hear) {
    if (after.number !== before.number) return hear('deal')
    if (after.status === 'lost' && before.status !== 'lost') return hear('boom')
    if (after.status === 'won' && before.status !== 'won') return hear('win', after.chain)
    if (before.haul > 0 && after.haul === 0) return hear('bank', before.chain)
    if (after.blasts < before.blasts) return hear('blast')
    if (after.fuses < before.fuses) return hear('fizz')
    const opened = count(after.cells, OPEN) - count(before.cells, OPEN)
    if (opened > 0) return hear('dig', opened)
    const flagged = after.flags - before.flags
    if (flagged !== 0) hear(flagged > 0 ? 'flag' : 'unflag')
  },

  merge({ board: before }, { board: after }, hear) {
    if (after.number !== before.number) return hear('deal')
    if (after.hammers < before.hammers) return hear('smash')
    if (after.rescues < before.rescues) return hear('smash')
    if (after.undos < before.undos) return hear('undo')
    if (after.stuck && !before.stuck) return hear('stuck')
    if (after.best > before.best && after.best >= PROUD)
      return hear('record', Math.min(HIGHEST, after.best))
    const known = new Map(before.tiles.map(({ id, power }) => [id, power]))
    const merged = after.tiles.filter(({ id, power }) => (known.get(id) ?? power) !== power)
    if (merged.length > 0)
      return hear('merge', Math.min(HIGHEST, Math.max(...merged.map(({ power }) => power))))
    if (after.tiles.some(({ id }) => !known.has(id))) hear('slide')
  },

  tower({ board: before }, { board: after }, hear) {
    if (after.number !== before.number || after.disks !== before.disks) return hear('deal')
    if (after.done && !before.done) return hear('win', Math.min(5, after.flawless))
    if (after.moves < before.moves) return hear(after.moves === 0 ? 'deal' : 'undo')
    if (after.moves === before.moves) return
    const grown = after.pegs.find((peg, at) => peg.length > before.pegs[at]!.length)
    if (grown) hear('drop', grown.at(-1))
  },

  snake({ board: before }, { board: after }, hear) {
    if (after.number !== before.number) return hear('deal')
    if (after.status !== before.status) {
      if (after.status === 'crashed') return hear('crash')
      if (after.status === 'full') return hear('win', 5)
      if (after.status === 'shed') return hear('shed')
      if (after.status === 'braked') return hear('brake')
    }
    if (after.bites > before.bites + 1) return hear('feast')
    if (after.bites > before.bites) return hear('bite', after.bites)
    if (after.heading !== before.heading) hear('steer')
  },

  sudoku(before, after, hear) {
    if (after.number !== before.number || after.side !== before.side) return hear('deal')
    if (after.status === 'won' && before.status !== 'won') return hear('win', 2)
    if (after.status === 'lost' && before.status !== 'lost') return hear('lose')
    if (after.slips > before.slips || after.erasers < before.erasers) return hear('wrong')
    const written = after.digits.filter((digit, at) => digit !== before.digits[at])
    if (written.length > 1) return hear('fill', written.length)
    if (written.length === 1) return hear('write', written[0])
    if (JSON.stringify(after.marks) !== JSON.stringify(before.marks)) hear('scribble')
  },

  pipes(before, after, hear) {
    if (after.number !== before.number || after.tiles.length !== before.tiles.length) {
      return hear('deal')
    }
    if (after.done && !before.done) return hear('win', 3)
    const wet = ({ reach }: typeof after) => reach.filter((tile) => tile !== null).length
    const more = wet(after) - wet(before)
    if (after.turns !== before.turns || after.rubber < before.rubber) hear('twist')
    if (more > 0) hear('flow', more)
    else if (more < 0) hear('dry')
  },

  nonogram(before, after, hear) {
    if (after.number !== before.number || after.side !== before.side) return hear('deal')
    if (after.status === 'won' && before.status !== 'won') {
      return after.easel === null ? hear('win', 4) : hear('memory')
    }
    if (after.status === 'lost' && before.status !== 'lost') return hear('lose')
    if (after.slips > before.slips || after.erasers < before.erasers) return hear('wrong')
    const done = ({ finished }: typeof after) => finished.filter(Boolean).length
    if (done(after) > done(before)) return hear('line', done(after) - done(before))
    if (count(after.cells, '#') > count(before.cells, '#')) {
      const cell = Array.from(after.cells).findIndex(
        (face, at) => face === '#' && before.cells[at] !== '#',
      )
      return hear('paint', cell % after.side)
    }
    if (after.cells !== before.cells) hear('cross')
  },

  arrows(before, after, hear) {
    if (after.number !== before.number) return hear('deal')
    if (after.done && !before.done) return hear('win', Math.min(5, after.longest))
    const gone = ({ arrows }: typeof after) => arrows.filter((arrow) => arrow.gone).length
    if (gone(after) > gone(before)) return hear('launch', after.chain)
    if (after.bumps > before.bumps) hear(after.chain < before.chain ? 'snap' : 'bump')
  },

  password(before, after, hear) {
    if (after.prize && !before.prize) return hear('win', after.slots.length)
    if (after.prize) return
    if (before.prize) return hear('deal')
    if (after.guesses.length > before.guesses.length) {
      return hear('line', 1 + after.guesses.at(-1)!.right)
    }
    const won = ({ won }: typeof after) => won?.filter(Boolean).length ?? 0
    if (won(after) > won(before)) return hear('write', won(after))
    const at = after.slots.findIndex((game, at) => game && game !== before.slots[at])
    if (at >= 0) hear('drop', at + 1)
  },

  reversi(before, after, hear) {
    if (!after.turn && before.turn) {
      const yours = after.discs.filter((side) => side === 'you').length
      return hear(yours * 2 > after.discs.filter(Boolean).length ? 'win' : 'lose', 3)
    }
    if (after.turn && !before.turn) return hear('deal')
    const turned = after.discs.filter((side, at) => side && before.discs[at] !== side).length
    if (turned > 0) hear('drop', Math.min(8, turned))
  },

  life(before, after, hear) {
    const placed = ({ cells }: typeof after) => cells.filter(Boolean).length
    if (after.step === null) {
      const more = placed(after) - placed(before)
      if (before.step === null && more !== 0) hear(more > 0 ? 'drop' : 'cross', 2)
      return
    }
    // The gardener works quietly.
    if (after.step === before.step || !after.byHand) return
    if (after.step < after.steps) return before.step === null ? hear('deal') : undefined
    const alive = placed(after)
    hear(alive > 0 ? 'win' : 'lose', Math.min(5, 1 + Math.floor(alive / 12)))
  },
}

const gather = (listen: (hear: Hear) => void): Cue[] => {
  const cues: Cue[] = []
  listen((effect, size = 0) => cues.push({ effect, size }))
  return cues
}

/** What happened on the board of a game. */
export const onBoard = (game: Play, before: View, after: View): Cue[] =>
  gather((hear) => {
    const [was, is] = [before[game], after[game]]
    if (!was || !is || was === is) return
    ;(listeners[game] as Listen<unknown>)(was, is, hear)
  })

/** What happened to the whole game. Only the greatest of these is heard. */
export const around = (before: View, after: View): Cue[] =>
  gather((hear) => {
    const generation = ({ volume }: View) => volume?.number ?? 1
    if (generation(after) !== generation(before)) return hear('handover')
    if (after.build.edition !== before.build.edition) return hear('retrain')
    if (games.some((game) => after[game] && !before[game])) return hear('arrival')
    if (after.feats.got.length > before.feats.got.length) return hear('sticker')
    const running = ({ power }: View) =>
      power?.surge?.running.reduce((all, { left }) => all + left, 0) ?? 0
    if (running(after) > running(before) + 1) return hear('turbo')
    const known = ({ build }: View) => build.talents.filter((talent) => talent.known).length
    if (known(after) > known(before)) return hear('learn')
    const levels = new Map(before.offers.map(({ upgrade, level }) => [upgrade, level]))
    const bought = after.offers.filter(({ upgrade, level }) => level > (levels.get(upgrade) ?? 0))
    if (bought.length > 0) return hear(bought.some((offer) => offer.tool) ? 'tool' : 'buy')
    const plugged = ({ power }: View) => power?.plugged.filter(Boolean).length ?? 0
    const more = plugged(after) - plugged(before)
    if (more !== 0) return hear(more > 0 ? 'plug' : 'unplug')
    if (after.hooks && before.hooks && after.hooks.number !== before.hooks.number) {
      hear('signal', after.hooks.path.length)
    }
  })
