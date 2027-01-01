import { engine } from '../engine/client.svelte'
import { games, guests, makes, type Guest } from '../engine/games'
import type { Feat, GameId, RecordsView } from '../engine/protocol'
import { sheets } from './sticker-sheets'

/**
 * What a player may already know of. The page about versions, the ones after a long
 * reset (`next`), and that there is such a reset at all (`generations`).
 */
export type Part = GameId | Guest | 'versions' | 'generations' | 'next'

/** What the player has come across, which only ever grows. */
export function reached(records: RecordsView): Set<Part> {
  const { all } = records
  const played = (game: GameId) =>
    all.solved[games.indexOf(game)]! > 0 || all.byHand[makes[game]] + all.byBots[makes[game]] > 0
  const parts = new Set<Part>(games.filter((game) => engine.isOpen(game) || played(game)))
  const { cracked, rematches, alive } = records.bests
  const met = { password: cracked, reversi: rematches, life: alive }
  for (const guest of guests) if (engine.isOpen(guest) || met[guest] > 0) parts.add(guest)
  if (records.finished > 0 || engine.knowsVersions) parts.add('versions')
  if (engine.volume) parts.add('generations')
  if ((engine.volume?.number ?? 1) > 1) parts.add('next')
  return parts
}

/** Achievements that would give away something still to come. */
const about: Partial<Record<Feat, Part>> = {
  mergeConflict: 'merge',
  flawless: 'tower',
  thatsTheGame: 'merge',
  snaaake: 'snake',
  nokia: 'snake',
  shipIt: 'versions',
  takeThis: 'tower',
  unlimitedPower: 'snake',
  neverGiveUp: 'versions',
  tenThousandHours: 'tower',
  trueFans: 'versions',
  sudo: 'sudoku',
  tenthDigit: 'sudoku',
  galaxyBrain: 'sudoku',
  deepResearch: 'sudoku',
  cogito: 'sudoku',
  agi: 'versions',
  seriesOfTubes: 'pipes',
  waterEverywhere: 'pipes',
  rubberDuck: 'pipes',
  dependencyHell: 'nonogram',
  measureTwice: 'pipes',
  soulPainter: 'nonogram',
  happyAccident: 'nonogram',
  nightAtTheMuseum: 'nonogram',
  bigPicture: 'nonogram',
  zeroShot: 'nonogram',
  pixelPerfect: 'nonogram',
  ouroboros: 'snake',
  speedrun: 'versions',
  newGamePlus: 'generations',
  deeper: 'next',
  allOfThem: 'nonogram',
  contextWindow: 'merge',
  balanced: 'nonogram',
  inTheKnee: 'arrows',
  forcePush: 'arrows',
  comingTogether: 'arrows',
  noScope: 'arrows',
  ifThisThenThat: 'arrows',
  rubeGoldberg: 'arrows',
  correctHorse: 'password',
  hunter2: 'password',
  boomer: 'reversi',
  move37: 'reversi',
  itsAlive: 'life',
  glider: 'life',
  snap: 'next',
  monaLisa: 'nonogram',
  groundhogDay: 'versions',
  plotTwist: 'next',
  singularity: 'versions',
}

export const isKnown = (feat: Feat, got: readonly Feat[], parts: Set<Part>) =>
  got.includes(feat) || !about[feat] || parts.has(about[feat])

/** The sheets that have turned up so far. One turns up with its first achievement, too. */
export const sheetsOf = (got: readonly Feat[], parts: Set<Part>) =>
  sheets
    .map((sheet, at) => ({ ...sheet, at }))
    .filter(({ feats, from }) => !from || parts.has(from) || feats.some((f) => got.includes(f)))
