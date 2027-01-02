import { engine } from '../engine/client.svelte'
import { isGame, type Play } from '../engine/games'
import type { Upgrade } from '../engine/protocol'
import { gameOf } from './shop'

/** The engine enforces the rules. Keep unavailable tools out of shortcuts,
 * tips and controls without hiding purchases or earnings upgrades. */
const aids: Record<Play, Upgrade[]> = {
  mines: [
    'minesChord',
    'minesFlags',
    'minesFuse',
    'minesOpening',
    'minesSweep',
    'minesHelper',
    'minesVeins',
    'minesBlast',
    'minesNext',
  ],
  merge: ['mergeUndo', 'mergeHammer', 'mergeRescue', 'mergeWild', 'mergeHelper', 'mergeNext'],
  tower: ['towerUndo', 'towerGuide', 'towerGrip', 'towerHelper', 'towerLoose', 'towerNext'],
  snake: [
    'snakeFood',
    'snakeBrake',
    'snakeSkin',
    'snakeOpen',
    'snakeReach',
    'snakeHelper',
    'snakeNext',
  ],
  sudoku: [
    'sudokuMarks',
    'sudokuLast',
    'sudokuEraser',
    'sudokuHelper',
    'sudokuDominoes',
    'sudokuStamp',
    'sudokuNext',
  ],
  pipes: ['pipesTurn', 'pipesSnug', 'pipesPatch', 'pipesRubber', 'pipesHelper', 'pipesNext'],
  nonogram: [
    'nonogramCrosses',
    'nonogramEraser',
    'nonogramRunning',
    'nonogramStart',
    'nonogramRoller',
    'nonogramHelper',
    'nonogramNext',
  ],
  arrows: [
    'arrowsTrace',
    'arrowsFlush',
    'arrowsGrace',
    'arrowsBuffer',
    'arrowsForce',
    'arrowsHelper',
    'arrowsNext',
  ],
  password: ['passwordNotes', 'passwordFill', 'passwordSticky', 'passwordHelper'],
  reversi: ['reversiHint', 'reversiUndo', 'reversiCorner', 'reversiHelper'],
  life: ['lifeSight', 'lifeMemory', 'lifeHelper'],
}

export function hasAssistance(game: Play) {
  return (
    engine.noHelp(game) ||
    aids[game].some((key) => engine.level(key) > 0) ||
    (isGame(game) &&
      (!!engine.hooks ||
        !!engine.build?.talents.some(
          ({ known, talent }) => known && (talent === 'opening' || talent === 'finish'),
        )))
  )
}

export function paused(upgrade: Upgrade) {
  const game = gameOf(upgrade)
  return engine.noHelp(game) && aids[game].includes(upgrade)
}

export const available = (upgrade: Upgrade) => engine.level(upgrade) > 0 && !paused(upgrade)
