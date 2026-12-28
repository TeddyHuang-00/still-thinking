import type { Upgrade } from '../engine/protocol'
import type { PageId } from './Nav.svelte'

const more =
  'M12 4c4 0 7 1 7 3s-3 3-7 3-7-1-7-3 3-3 7-3zM5 7v5c0 2 3 3 7 3s7-1 7-3V7M5 12v5c0 2 3 3 7 3s7-1 7-3v-5'
const bot = 'M5 9h14v10H5zM12 9V5M9.5 5h5M9 13v2M15 13v2M2 12v4M22 12v4'
const quicker = 'M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 13.5l3-3.5M9.5 3h5M12 3v3'

const learn = 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z'
// A wheel to steer with
const copilot =
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3.3 10.5L10 11.7M20.7 10.5L14 11.7M12 14v7'
const larger = 'M3 9h12v12H3zM3 15h12M9 9v12M15 3h6v6M21 3l-5 5'
const ahead = 'M3 3h18v18H3zM3 13h10V3M5.5 8l2 2L11 6'
const again = 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5'

/** For the tools that usually go by their name. */
export const toolIcons: Partial<Record<string, string>> = {
  log: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  menu: 'M4 6h16M4 12h16M4 18h16',
}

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
  arrows: 'M4 20V9h9M10 5.5L13.5 9 10 12.5M20 4v11h-8M15 11.5L11.5 15l3.5 3.5',
  progress:
    'M5 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6.6 7.4l3.8 3.3M6.6 16.6l3.8-3.3M17.4 7.4l-3.8 3.3M17.4 16.6l-3.8-3.3',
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
  nights: 'M2.5 12H7l2.5-7 4.5 14 2.5-7h5',
  overtime:
    'M7 7h10v10H7zM10.5 10.5h3v3h-3zM9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5',
  calendar: 'M4 3v17h17M7.5 16.5c6 0 9-3.5 10-11M13.8 8.5l3.8-3.7 2.7 4.5',
  queue: 'M9 6h11M9 12h11M9 18h7M4 6h.01M4 12h.01M4 18h.01',
  habits: 'M3 4h18v16H3zM7 9l3 3-3 3M12.5 15.5H17',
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
  minesHelper: copilot,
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
  mergeRescue: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  mergeGrid: larger,
  mergeHelper: copilot,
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
  towerHelper: copilot,
  towerLoose: 'M4 12h16v4H4zM8 16h8v4H8zM12 9V3M9 6l3 3 3-3',
  towerNext: again,
  snakeDesk: pageIcons.snake,
  snakeCourt: larger,
  snakeSpeed: 'M4 5l7 7-7 7M12 5l7 7-7 7',
  snakeFood:
    'M8 8a4.5 4.5 0 1 0 .01 0M8 8c0-2 1-3 3-4M17 12a3.5 3.5 0 1 0 .01 0M17 12c0-1.5.8-2.5 2.5-3',
  snakeGold: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.7l-5.3 3 1.1-6.1L3.4 9.4l6-.8z',
  snakeBrake: 'M5.5 9.5a2.5 2.5 0 1 0 0 5.0 2.5 2.5 0 0 0 0-5.0zM11 12h10M11 6h7M11 18h8',
  snakeSkin:
    'M13.5 20H15a4 4 0 0 0 0-8H9a3.5 3.5 0 0 1 0-7h3M12 5a3 2.6 0 0 1 6 0 3 2.6 0 0 1-6 0zM18 5h3.5M15 4.9h.01M12 17l-2 5M6.5 20h.01M2.5 20h.01',
  snakeLogic: learn,
  snakeHelper: copilot,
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
  sudokuHelper: copilot,
  sudokuDominoes: 'M3 12h13M11.5 7.5L16 12l-4.5 4.5M20 6v12',
  sudokuStamp:
    'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6zM7 7h.01M17 7h.01M7 17h.01M17 17h.01',
  sudokuNext: again,
  studyLines:
    'M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  studyPairs: 'M12 3v2.5M12 8v2.5M12 13v2.5M12 18v3M9 6L3 18h6zM15 6l6 12h-6z',
  studyWings:
    'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM10.6 6.6L7.4 10.4M13.4 6.6l3.2 3.8M5.2 13.9L3 20M6.8 13.9L9 20M18 14v6',
  studyPractice:
    'M2.5 7h19v11h-19zM6 10.7h.01M9 10.7h.01M12 10.7h.01M15 10.7h.01M18 10.7h.01M7.5 14.5h9',
  studyTempo:
    'M15 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15 9v3.2l2.2 1.5M1.5 8.5H6M1.5 12h3.5M1.5 15.5H6',
  studyOffices:
    'M8.5 3h7v6h-7zM2.5 15.5h5v5h-5zM9.5 15.5h5v5h-5zM16.5 15.5h5v5h-5zM12 9v6.5M5 15.5v-3h14v3',
  studyShifts: 'M3 7h16M15 3.5L19 7l-4 3.5M3 17h16M15 13.5l4 3.5-4 3.5',
  pipesDesk: pageIcons.pipes,
  pipesYield: more,
  pipesCrew: bot,
  pipesPace: quicker,
  pipesTurn: 'M4 9h10a5 5 0 0 1 0 10H9M8 5L4 9l4 4',
  pipesSnug:
    'M2.5 11h6v8h-6zM15.5 11h6v8h-6zM8.5 13h7M8.5 17h7M12 3v4M6.5 4.5l1.5 3M17.5 4.5L16 7.5',
  pipesWorks: larger,
  pipesThrift:
    'M9 18V3l9 3.5L9 10M4 18.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5S11.8 16 9 16s-5 1.1-5 2.5zM19 19.5h.01',
  pipesPressure: 'M12 4a9 9 0 0 0-8 13h16a9 9 0 0 0-8-13zM12 14l4-5M7 13h.01M17 13h.01',
  pipesPatch:
    'M4.5 12.5l8-8a4.95 4.95 0 0 1 7 7l-8 8a4.95 4.95 0 0 1-7-7zM6.7 10.3l7 7M10.3 6.7l7 7M12 10.8h.01M12 13.2h.01',
  pipesRubber:
    'M9 3h6v3a3 3 0 0 0 3 3h3v6h-3a3 3 0 0 0-3 3v3H9v-3a3 3 0 0 0-3-3H3V9h3a3 3 0 0 0 3-3z',
  pipesHelper: copilot,
  pipesNext: again,
  pipesLogic: learn,
  main: 'M2 9h5v6H2zM9.5 9h5v6h-5zM17 9h5v6h-5zM7 12h2.5M14.5 12H17',
  mainStrength: 'M3 12h18M17 8l4 4-4 4M3 7h9M3 17h9',
  nonogramDesk: pageIcons.nonogram,
  nonogramYield: more,
  nonogramCrew: bot,
  nonogramPace: quicker,
  nonogramCrosses: 'M4 4l6 6M10 4l-6 6M14 14l6 6M20 14l-6 6M14 4h6v6h-6zM4 14h6v6H4z',
  nonogramSizes: larger,
  nonogramEraser: 'M8 20l-5-5L14 4l6 6-10 10zM9 9l6 6M12 20h9',
  nonogramLines: 'M3 6h18M3 12h18M3 18h12M18 16l2 2 3-4',
  nonogramRunning:
    'M10 3l9 9-8 8-8-8zM4.5 13h13.5M20.5 15.5c1 1.5 1.5 2.3 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.9.5-1.7 1.5-3.2z',
  nonogramStart: 'M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  nonogramRoller: 'M4 4h14v6H4zM18 7h3v5h-9v3M10 15h4v6h-4z',
  nonogramHelper: copilot,
  nonogramNext: again,
  nonogramLogic: learn,
  arrowsDesk: pageIcons.arrows,
  arrowsYield: more,
  arrowsCrew: bot,
  arrowsPace: quicker,
  arrowsLogic: learn,
  arrowsTrace:
    'M2.5 12c3-5 6-7 9.5-7s6.5 2 9.5 7c-3 5-6 7-9.5 7s-6.5-2-9.5-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  arrowsSizes: larger,
  arrowsFlush: 'M3 7h11M11 3.5L14.5 7 11 10.5M3 17h11M11 13.5l3.5 3.5-3.5 3.5M19 4v16',
  arrowsGrace:
    'M12 21C6 17 3 13.5 3 9.5A4.700 4.700 0 0 1 12 7.5 4.700 4.700 0 0 1 21 9.5c0 4-3 7.5-9 11.5zM8 12h8',
  arrowsChain:
    'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  arrowsBuffer: 'M4 5h16v14H4zM8 9v6M12 9v6M16 9v6',
  arrowsForce: 'M3 12h13M12 7.5L16.5 12 12 16.5M16.5 4v4.5M16.5 15.5V20M20 9v6',
  arrowsHelper: copilot,
  arrowsNext: again,
  hooks: 'M16 7v7.5a5.5 5.5 0 0 1-11 0V11l3.5 3.5M16 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  hookEffects: 'M14.5 6.5a4 4 0 0 0-5 5L3.5 17.5l3 3 6-6a4 4 0 0 0 5-5l-2.5 2.5-3-3z',
  hookEvents: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9zM10 19.5a2 2 0 0 0 4 0',
  hookGain: 'M4 9v6h4l6 5V4L8 9zM17.5 9a4 4 0 0 1 0 6M20 6.5a8 8 0 0 1 0 11',
  hookRelay: 'M3 12h4M17 12h4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM10.5 9.5l3 2.5-3 2.5',
  studyReviews:
    'M9 3h6M10 3v6L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9V3M7.5 14h9',
}
