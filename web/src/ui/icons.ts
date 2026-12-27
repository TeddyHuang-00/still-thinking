import type { Upgrade } from '../engine/protocol'
import type { PageId } from './Nav.svelte'

const more =
  'M12 4c4 0 7 1 7 3s-3 3-7 3-7-1-7-3 3-3 7-3zM5 7v5c0 2 3 3 7 3s7-1 7-3V7M5 12v5c0 2 3 3 7 3s7-1 7-3v-5'
const bot = 'M5 9h14v10H5zM12 9V5M9.5 5h5M9 13v2M15 13v2M2 12v4M22 12v4'
const quicker = 'M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 13.5l3-3.5M9.5 3h5M12 3v3'

const learn = 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z'
const hand =
  'M8 14V6.5a1.5 1.5 0 0 1 3 0V11M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v6M17 9a1.5 1.5 0 0 1 3 0v6c0 4-2.5 6.5-6.5 6.5-3 0-4.6-1.2-6-3.5l-3.2-4.6a1.6 1.6 0 0 1 2.6-1.8L8 14'
const larger = 'M3 9h12v12H3zM3 15h12M9 9v12M15 3h6v6M21 3l-5 5'
const ahead = 'M3 3h18v18H3zM3 13h10V3M5.5 8l2 2L11 6'
const again = 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5'

/** One picture for each page. */
export const pageIcons: Record<PageId, string> = {
  mines: 'M7 3v18M7 4l11 4-11 5',
  merge: 'M3 3h18v18H3zM12 3v18M3 12h18',
  tower: 'M12 3v5M9 8h6v4H9zM6 12h12v4H6zM3 16h18v4H3z',
  snake:
    'M4 20h11a4 4 0 0 0 0-8H9a3.5 3.5 0 0 1 0-7h3M12 5a3 2.6 0 0 1 6 0 3 2.6 0 0 1-6 0zM18 5h3.5M15 4.9h.01',
  sudoku: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  pipes: 'M3 6h8a7 7 0 0 1 7 7v5M3 11h7a3 3 0 0 1 3 3v4M11 18h9v3h-9zM3 4v9',
  nonogram: 'M8 8h13v13H8zM12 3v2M17 3v2M3 12h2M3 17h2M11 11h3.5v3.5H11zM14.5 14.5H18V18h-3.5z',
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
  overtime: 'M10.5 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM10.5 9.5v4l2.5 1.5M19.5 2.5v5M17 5h5',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h3M13 17h3',
  queue: 'M9 6h11M9 12h11M9 18h7M4 6h.01M4 12h.01M4 18h.01',
  habits: 'M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8.5M3.5 4v4.5H8M12 7.5V12l3 2',
  // Opens everything around a number
  minesChord:
    'M9 9h6v6H9zM12 6V3M12 18v3M6 12H3M18 12h3M6.2 6.2L4 4M17.8 6.2L20 4M6.2 17.8L4 20M17.8 17.8L20 20',
  minesFlags: 'M7 3v18M7 4l11 4-11 5',
  minesChain:
    'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  minesPlots: larger,
  minesFuse: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4',
  minesOpening: ahead,
  minesSweep: 'M14 3l-5 9M6 12l7 3-2 6H3zM17 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  minesLogic: learn,
  minesHelper: hand,
  minesVeins: 'M6 4h12l3 5-9 11L3 9zM3 9h18M9 9l3 11 3-11-3-5z',
  minesBlast:
    'M3 15.5l8.5-8.5 5.5 5.5L8.5 21zM6.2 12.3l5.5 5.5M9 9.5l5.5 5.5M14.3 9.7c.4-2.7 1.7-4 4-4M20.5 8l.8.8M22 5.5h.01M20.5 3l.8-.8',
  minesDensity:
    'M9 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM9 9V6.5M9 19v2.5M4 14H1.5M14 14h2.5M5.5 10.5L4 9M12.5 17.5L14 19M5.5 17.5L4 19M18.5 3v5M16 5.5h5M19 20h3.5',
  minesNext: again,
  mergeDesk: pageIcons.merge,
  mergeUndo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3',
  mergeCombo: 'M4 20l5-6 4 3 7-10M15 7h5v5',
  mergeHammer: 'M13 3l7 6-3 3-7-6zM13 9L4 19l2 2 9-10',
  mergeSeeds: 'M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7zM12 14c0-4 3-6 8-6 0 4-3 6-8 6z',
  mergeRescue:
    'M12 21C5 16 3 12 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 7-9 12zM12 10v6M9 13h6',
  mergeGrid: larger,
  mergeHelper: hand,
  mergeWild:
    'M3 3h18v18H3zM12 6.8l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z',
  mergeNext: again,
  mergeLogic: learn,
  towerDesk: pageIcons.tower,
  towerUndo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3',
  towerGuide: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  towerFlawless:
    'M12 3l2.5 2.5H18V9l2.5 3L18 15v3.5h-3.5L12 21l-2.5-2.5H6V15l-2.5-3L6 9V5.5h3.5zM9 12l2 2 4-4',
  towerGrip: 'M5 17h14v4H5zM8 13h8v4H8zM3 13V8h18v5M12 8V3',
  towerPeg: 'M3 20h18M5 20V6M10 20V6M15 20V6M20 20V6',
  towerHelper: hand,
  towerLoose: 'M4 12h16v4H4zM8 16h8v4H8zM12 9V3M9 6l3 3 3-3',
  towerNext: again,
  snakeDesk: pageIcons.snake,
  snakeCourt: larger,
  snakeSpeed: 'M4 5l7 7-7 7M12 5l7 7-7 7',
  snakeFood:
    'M8 8a4.5 4.5 0 1 0 .01 0M8 8c0-2 1-3 3-4M17 12a3.5 3.5 0 1 0 .01 0M17 12c0-1.5.8-2.5 2.5-3',
  snakeGold: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.7l-5.3 3 1.1-6.1L3.4 9.4l6-.8z',
  snakeBrake: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM9 8v8M15 8v8',
  snakeSkin:
    'M13.5 20H15a4 4 0 0 0 0-8H9a3.5 3.5 0 0 1 0-7h3M12 5a3 2.6 0 0 1 6 0 3 2.6 0 0 1-6 0zM18 5h3.5M15 4.9h.01M12 17l-2 5M6.5 20h.01M2.5 20h.01',
  snakeLogic: learn,
  snakeHelper: hand,
  snakeOpen: 'M5 8V4h14v4M5 16v4h14v-4M2 12h19M17.5 8.5L21 12l-3.5 3.5',
  snakeReach: 'M3 7h4a5 5 0 0 1 0 10H3M12 12h5M17 12l4-3.5M17 12l4 3.5M7 10.5h.01',
  plug: 'M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5',
  voltage: 'M9.5 2L3 13h5l-1.5 9L14 10H9zM19 21V7M16 10l3-3 3 3',
  surge: 'M13 2L5 14h6l-1 8 8-12h-6z',
  snakeNext: again,
  sudokuDesk: pageIcons.sudoku,
  sudokuYield: more,
  sudokuCrew: bot,
  sudokuPace: quicker,
  // A pencil
  sudokuMarks: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4',
  sudokuLast: 'M3 12h18v8H3zM9 12v8M15 12v8M6 16h.01M12 16h.01M18 3v5.5M15.7 6.5L18 8.8l2.3-2.3',
  sudokuGrids: larger,
  sudokuEraser: 'M8 20l-5-5L14 4l6 6-10 10zM9 9l6 6M12 20h9',
  sudokuHouse: 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
  sudokuGrades: 'M4 20h4v-5H4zM10 20h4V10h-4zM16 20h4V4h-4z',
  sudokuHelper: hand,
  sudokuDominoes:
    'M2 5h3v16H2zM10.3 21L7.4 20.3L10.6 6.2L13.6 6.9zM16.3 21L13.7 19.5L19.5 9.1L22.1 10.5z',
  sudokuStamp: 'M9 4a3 3 0 0 1 6 0c0 3-1 4-1 7h5v5H5v-5h5c0-3-1-4-1-7zM5 20h14',
  sudokuNext: again,
  studyLines: 'M4 6h16M4 12h16M4 18h16M16 3l4 3-4 3M8 15l-4 3 4 3',
  studyPairs: 'M3 8h7v8H3zM14 8h7v8h-7zM10 12h4',
  studyWings:
    'M12 8v11M12 11C10.5 6 6.5 3.5 2.5 4.5 2.5 9.5 6 12.5 12 12.5M12 11C13.5 6 17.5 3.5 21.5 4.5 21.5 9.5 18 12.5 12 12.5M12 12.5c-4 0-6.5 2-6.5 5.5 3 1.5 5.5-.5 6.5-3M12 12.5c4 0 6.5 2 6.5 5.5-3 1.5-5.5-.5-6.5-3',
  studyPractice: 'M12 4H4v16h16v-8M9.5 14.5l.9-3.9L18.5 2.5l3 3-8.1 8.1z',
  studyTempo: 'M8 21l2-17h4l2 17zM12 15l6-9M9 11h6',
  studyOffices: 'M4 21V7l8-4v18M12 9h8v12M4 21h16M8 9v.01M8 13v.01M8 17v.01M16 13v.01M16 17v.01',
  studyShifts: quicker,
  pipesDesk: pageIcons.pipes,
  pipesYield: more,
  pipesCrew: bot,
  pipesPace: quicker,
  pipesTurn: 'M4 9h10a5 5 0 0 1 0 10H9M8 5L4 9l4 4',
  pipesSnug:
    'M2.5 11h6v8h-6zM15.5 11h6v8h-6zM8.5 13h7M8.5 17h7M12 3v4M6.5 4.5l1.5 3M17.5 4.5L16 7.5',
  pipesWorks: larger,
  pipesThrift: 'M20 13a8 8 0 1 1-2.5-5.8M18 2.5v5h-5M9 13h6',
  pipesPressure: 'M12 4a9 9 0 0 0-8 13h16a9 9 0 0 0-8-13zM12 14l4-5M7 13h.01M17 13h.01',
  pipesPatch:
    'M4.5 12.5l8-8a4.95 4.95 0 0 1 7 7l-8 8a4.95 4.95 0 0 1-7-7zM6.7 10.3l7 7M10.3 6.7l7 7M12 10.8h.01M12 13.2h.01',
  pipesRubber:
    'M9 3h6v3a3 3 0 0 0 3 3h3v6h-3a3 3 0 0 0-3 3v3H9v-3a3 3 0 0 0-3-3H3V9h3a3 3 0 0 0 3-3z',
  pipesHelper: hand,
  pipesNext: again,
  pipesLogic: learn,
  main: 'M2 11h20v7H2zM6 8.5v12M18 8.5v12M12 11V5M8 5h8',
  mainStrength: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14a3 3 0 0 0 3 3',
  nonogramDesk: pageIcons.nonogram,
  nonogramYield: more,
  nonogramCrew: bot,
  nonogramPace: quicker,
  nonogramCrosses: 'M4 4l6 6M10 4l-6 6M14 14l6 6M20 14l-6 6M14 4h6v6h-6zM4 14h6v6H4z',
  nonogramSizes: larger,
  nonogramEraser: 'M8 20l-5-5L14 4l6 6-10 10zM9 9l6 6M12 20h9',
  nonogramLines: 'M3 6h18M3 12h18M3 18h12M18 16l2 2 3-4',
  nonogramRunning:
    'M12 2.5c2.5 3 3.5 4.7 3.5 6.5a3.5 3.5 0 0 1-7 0c0-1.8 1-3.5 3.5-6.5zM3 16h18v5H3zM9 16v5M15 16v5',
  nonogramStart: ahead,
  nonogramRoller: 'M4 4h14v6H4zM18 7h3v5h-9v3M10 15h4v6h-4z',
  nonogramHelper: hand,
  nonogramNext: again,
  nonogramLogic: learn,
  studyReviews:
    'M3 4h18v13h-9l-4.5 4v-4H3zM12 6.5l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z',
}
