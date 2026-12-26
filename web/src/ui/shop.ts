import type { GameId, Upgrade } from '../engine/protocol'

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
  nights: 'tower',
  overtime: 'tower',
  calendar: 'tower',
}

/** The page that sells an upgrade. A game is opened from the one before it. */
export function soldOn(upgrade: Upgrade): GameId {
  if (upgrade === 'mergeDesk') return 'mines'
  if (upgrade === 'towerDesk') return 'merge'
  return played[upgrade]
}
