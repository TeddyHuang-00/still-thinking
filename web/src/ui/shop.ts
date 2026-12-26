import type { GameId, Upgrade } from '../engine/protocol'

/** The page on which each upgrade is sold. */
export const sold: Record<Upgrade, GameId> = {
  minesYield: 'mines',
  minesCrew: 'mines',
  minesPace: 'mines',
  minesLogic: 'mines',
  minesPlots: 'mines',
  mergeDesk: 'mines',
  mergeYield: 'merge',
  mergeCrew: 'merge',
  mergePace: 'merge',
  mergeLogic: 'merge',
  mergeGrid: 'merge',
  towerDesk: 'merge',
  towerCrew: 'tower',
  towerPace: 'tower',
  towerDisks: 'tower',
  towerPeg: 'tower',
  nights: 'tower',
  overtime: 'tower',
  calendar: 'tower',
}
