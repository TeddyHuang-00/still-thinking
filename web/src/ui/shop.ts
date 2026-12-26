import type { GameId, Stock, Upgrade } from '../engine/protocol'

/** The game that each upgrade belongs to. */
export const played: Record<Upgrade, GameId> = {
  minesYield: 'mines',
  minesCrew: 'mines',
  minesPace: 'mines',
  minesLogic: 'mines',
  minesPlots: 'mines',
  minesChord: 'mines',
  minesFlags: 'mines',
  minesChain: 'mines',
  minesFuse: 'mines',
  minesOpening: 'mines',
  minesSweep: 'mines',
  minesHelper: 'mines',
  minesVeins: 'mines',
  minesNext: 'mines',
  minesBlast: 'mines',
  minesDensity: 'mines',
  mergeDesk: 'merge',
  mergeYield: 'merge',
  mergeCrew: 'merge',
  mergePace: 'merge',
  mergeLogic: 'merge',
  mergeGrid: 'merge',
  mergeUndo: 'merge',
  mergeCombo: 'merge',
  mergeHammer: 'merge',
  mergeSeeds: 'merge',
  mergeRescue: 'merge',
  mergeHelper: 'merge',
  mergeWild: 'merge',
  mergeNext: 'merge',
  towerDesk: 'tower',
  towerCrew: 'tower',
  towerPace: 'tower',
  towerDisks: 'tower',
  towerPeg: 'tower',
  towerUndo: 'tower',
  towerGuide: 'tower',
  towerFlawless: 'tower',
  towerGrip: 'tower',
  towerHelper: 'tower',
  towerLoose: 'tower',
  towerNext: 'tower',
  snakeDesk: 'snake',
  snakeYield: 'snake',
  snakeCrew: 'snake',
  snakePace: 'snake',
  snakeLogic: 'snake',
  snakeCourt: 'snake',
  snakeSpeed: 'snake',
  snakeFood: 'snake',
  snakeGold: 'snake',
  snakeBrake: 'snake',
  snakeSkin: 'snake',
  snakeHelper: 'snake',
  snakeOpen: 'snake',
  snakeReach: 'snake',
  snakeNext: 'snake',
  plug: 'snake',
  voltage: 'snake',
  surge: 'snake',
  nights: 'tower',
  overtime: 'tower',
  calendar: 'tower',
  queue: 'tower',
  habits: 'mines',
}

/** The resources that a price asks for. */
export const costs = (price: Stock) =>
  (Object.keys(price) as (keyof Stock)[]).filter((name) => price[name] > 0)

/** The page that sells an upgrade. A game is opened from the one before it. */
export function soldOn(upgrade: Upgrade): GameId {
  if (upgrade === 'mergeDesk') return 'mines'
  if (upgrade === 'towerDesk') return 'merge'
  if (upgrade === 'snakeDesk') return 'tower'
  return played[upgrade]
}
