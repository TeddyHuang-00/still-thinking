import type { Upgrade } from '../engine/protocol'
import type { PageId } from './Nav.svelte'

const more =
  'M12 4c4 0 7 1 7 3s-3 3-7 3-7-1-7-3 3-3 7-3zM5 7v5c0 2 3 3 7 3s7-1 7-3V7M5 12v5c0 2 3 3 7 3s7-1 7-3v-5'
const bot = 'M5 9h14v10H5zM12 9V5M9.5 5h5M9 13v2M15 13v2M2 12v4M22 12v4'
const quicker = 'M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 13.5l3-3.5M9.5 3h5M12 3v3'

const learn = 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z'
const again = 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5'

/** One picture for each page. */
export const pageIcons: Record<PageId, string> = {
  mines: 'M7 3v18M7 4l11 4-11 5',
  merge: 'M3 3h18v18H3zM12 3v18M3 12h18',
  tower: 'M12 3v5M9 8h6v4H9zM6 12h12v4H6zM3 16h18v4H3z',
  snake: 'M4 18h12a4 4 0 0 0 0-8H8a3 3 0 0 1 0-6h9M17 2v4M20 4h.01',
  sudoku: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  pipes: 'M3 6h8a7 7 0 0 1 7 7v5M3 11h7a3 3 0 0 1 3 3v4M11 18h9v3h-9zM3 4v9',
  progress: 'M4 4h13v16H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2M7 8h7M7 12h7M7 16h4',
}

/** Line drawings for everything in the shop, on a grid of 24 by 24. */
export const icons: Record<Upgrade, string> = {
  minesYield: more,
  minesCrew: bot,
  minesPace: quicker,
  mergeYield: more,
  mergeCrew: bot,
  mergePace: quicker,
  towerCrew: bot,
  towerPace: quicker,
  snakeYield: more,
  snakeCrew: bot,
  snakePace: quicker,
  towerDisks: 'M3 20h11v-4H3zM5 16h7v-4H5zM18.5 20V6M15.5 9l3-3 3 3',
  nights: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  overtime: 'M20.5 10A9 9 0 1 0 21 12M12 7v5l3.5 2M21 4v6h-6',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h3M13 17h3',
  queue: 'M9 6h11M9 12h11M9 18h7M4 6h.01M4 12h.01M4 18h.01',
  habits: 'M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8.5M3.5 4v4.5H8M12 7.5V12l3 2',
  // A pointer in the middle of its neighbours
  minesChord: 'M9 9h6v6H9zM4 4h2M18 4h2M4 20h2M18 20h2M12 3v2M12 19v2M3 12h2M19 12h2',
  minesFlags: 'M7 3v18M7 4l11 4-11 5',
  minesChain:
    'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  minesPlots: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  minesFuse: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4',
  minesOpening: 'M4 4h16v16H4zM8 8h8v8H8z',
  minesSweep: 'M14 3l-5 9M6 12l7 3-2 6H3zM17 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  minesLogic: learn,
  minesHelper:
    'M8 12V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 7-5 7-4 0-5-2-7-6l-1-2c1-1 2-1 4 1',
  minesVeins: 'M6 4h12l3 5-9 11L3 9zM3 9h18M9 9l3 11 3-11-3-5z',
  minesBlast: 'M5 13h9v8H5zM8 13v8M14 15c4 0 2-6 6-6M20 5v2M17 7l1 1M22 8l-1 1',
  minesDensity:
    'M9 11a5 5 0 1 0 .01 0M9 8.5V11M4 16h-.8M14.8 16h-.8M18 4a2.5 2.5 0 1 0 .01 0M19 14a2 2 0 1 0 .01 0',
  minesNext: again,
  mergeDesk: pageIcons.merge,
  mergeUndo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3',
  mergeCombo: 'M4 20l5-6 4 3 7-10M15 7h5v5',
  mergeHammer: 'M13 3l7 6-3 3-7-6zM13 9L4 19l2 2 9-10',
  mergeSeeds: 'M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7zM12 14c0-4 3-6 8-6 0 4-3 6-8 6z',
  mergeRescue:
    'M12 21C5 16 3 12 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 7-9 12zM12 10v6M9 13h6',
  mergeGrid: 'M3 3h18v18H3zM8 8h8v8H8zM3 8h5M16 8h5M3 16h5M16 16h5M8 3v5M16 3v5M8 16v5M16 16v5',
  mergeHelper: 'M3 8h12M11 4l4 4-4 4M21 16H9M13 12l-4 4 4 4',
  mergeWild: 'M12 3l3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1z',
  mergeNext: again,
  mergeLogic: learn,
  towerDesk: pageIcons.tower,
  towerUndo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3',
  towerGuide: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  towerFlawless:
    'M12 3l2.5 2.5H18V9l2.5 3L18 15v3.5h-3.5L12 21l-2.5-2.5H6V15l-2.5-3L6 9V5.5h3.5zM9 12l2 2 4-4',
  towerGrip: 'M4 15h16v4H4zM6 11h12v4H6zM12 8V3M9 5l3-2 3 2',
  towerPeg: 'M3 20h18M5 20V6M10 20V6M15 20V6M20 20V6',
  towerHelper: 'M4 20h16M7 20v-6h4M17 20V9M7 9c0-4 9-6 10-1M14 6l3 3 3-3',
  towerLoose: 'M4 12h16v4H4zM8 16h8v4H8zM12 9V3M9 6l3 3 3-3',
  towerNext: again,
  snakeDesk: pageIcons.snake,
  snakeCourt: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M9 12h6',
  snakeSpeed: 'M4 5l7 7-7 7M12 5l7 7-7 7',
  snakeFood:
    'M8 8a4.5 4.5 0 1 0 .01 0M8 8c0-2 1-3 3-4M17 12a3.5 3.5 0 1 0 .01 0M17 12c0-1.5.8-2.5 2.5-3',
  snakeGold: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.7l-5.3 3 1.1-6.1L3.4 9.4l6-.8z',
  snakeBrake: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM9 8v8M15 8v8',
  snakeSkin: 'M3 17h7a3.5 3.5 0 0 0 0-7H9M14 5l-3 14M16 14h2M20 14h1M16 9a3 3 0 0 1 3-3h2',
  snakeLogic: learn,
  snakeHelper:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3.5 10l6.5 1M14 11l6.5-1M12 14v7',
  snakeOpen: 'M8 4H4v16h4M16 4h4v16h-4M1 12h6M17 12h6M20 9l3 3-3 3',
  snakeReach: 'M3 12h11M14 12l5-4M14 12l5 4M5 8a5 5 0 0 0 0 8',
  plug: 'M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5',
  voltage: 'M4 20V10M10 20V6M16 20V2M2 20h18',
  surge: 'M13 2L5 14h6l-1 8 8-12h-6z',
  snakeNext: again,
  sudokuDesk: pageIcons.sudoku,
  sudokuYield: more,
  sudokuCrew: bot,
  sudokuPace: quicker,
  // A pencil
  sudokuMarks: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4',
  sudokuLast: 'M3 8h18v8H3zM9 8v8M15 8v8M17 12h2',
  sudokuGrids: 'M4 20V4h16M4 20l16-16M4 20h16V4M12 4v16',
  sudokuEraser: 'M8 20l-5-5L14 4l6 6-10 10zM9 9l6 6M12 20h9',
  sudokuHouse: 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
  sudokuGrades: 'M4 20h4v-5H4zM10 20h4V10h-4zM16 20h4V4h-4z',
  sudokuHelper: 'M4 20l1-4L15 6l3 3L8 19zM16 3l2 1 1 2 1-2 2-1-2-1-1-2-1 2zM13 21h8',
  sudokuDominoes: 'M4 5l3-1 4 15-3 1zM10 7l3-1 4 13-3 1zM17 10l3-1 2 9',
  sudokuStamp: 'M9 4a3 3 0 0 1 6 0c0 3-1 4-1 7h5v5H5v-5h5c0-3-1-4-1-7zM5 20h14',
  sudokuNext: again,
  studyLines: 'M4 6h16M4 12h16M4 18h16M16 3l4 3-4 3M8 15l-4 3 4 3',
  studyPairs: 'M7 8a4 4 0 1 0 .01 0M17 8a4 4 0 1 0 .01 0M11 12h2',
  studyWings: 'M12 20V8M12 8C10 4 6 3 2 4c0 5 4 8 10 8M12 8c2-4 6-5 10-4 0 5-4 8-10 8',
  studyPractice: 'M4 20l1-4L16 5l3 3L8 19zM4 10V4h6',
  studyTempo: 'M8 21l2-17h4l2 17zM12 15l6-9M9 11h6',
  studyOffices: 'M4 21V7l8-4v18M12 9h8v12M4 21h16M8 9v.01M8 13v.01M8 17v.01M16 13v.01M16 17v.01',
  studyShifts: quicker,
  pipesDesk: pageIcons.pipes,
  pipesYield: more,
  pipesCrew: bot,
  pipesPace: quicker,
  pipesTurn: 'M4 9h10a5 5 0 0 1 0 10H9M8 5L4 9l4 4',
  pipesSnug: 'M3 8h5v8H3zM16 8h5v8h-5zM8 10h3v4H8zM13 10h3v4h-3zM12 3v3M12 18v3',
  pipesWorks: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M8 12h8M12 8v8',
  pipesThrift: 'M12 3a9 9 0 1 0 .01 0M12 7v5h4M8 17h8',
  pipesPressure: 'M12 4a9 9 0 0 0-8 13h16a9 9 0 0 0-8-13zM12 14l4-5M7 13h.01M17 13h.01',
  pipesPatch: 'M4 8l12-4 4 12-12 4zM9 10l5 4M14 10l-5 4',
  pipesRubber: 'M4 15c0-8 5-10 8-6s8 2 8-4M4 19c0-3 1-6 4-6 4 0 4 4 8 3 3-1 4-4 4-7',
  pipesHelper: 'M14 4a5 5 0 0 0-6 7L3 16l4 4 5-5a5 5 0 0 0 7-6l-3 3-3-1-1-3z',
  pipesNext: again,
  pipesLogic: learn,
  main: 'M3 9h18v6H3zM7 6v12M17 6v12M12 15v5M9 20h6',
  mainStrength: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14a3 3 0 0 0 3 3',
  studyReviews: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.7l-5.3 3 1.1-6.1L3.4 9.4l6-.8z',
}
