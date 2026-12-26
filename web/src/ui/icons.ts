import type { Upgrade } from '../engine/protocol'

/** Line drawings for upgrades that change a game, on a grid of 24 by 24. */
export const icons: Partial<Record<Upgrade, string>> = {
  // A pointer in the middle of its neighbours
  minesChord: 'M9 9h6v6H9zM4 4h2M18 4h2M4 20h2M18 20h2M12 3v2M12 19v2M3 12h2M19 12h2',
  minesFlags: 'M7 3v18M7 4l11 4-11 5',
  minesChain:
    'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  minesPlots: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  minesFuse: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4',
  minesOpening: 'M4 4h16v16H4zM8 8h8v8H8z',
  minesSweep: 'M14 3l-5 9M6 12l7 3-2 6H3zM17 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  minesLogic: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z',
  minesHelper:
    'M8 12V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 7-5 7-4 0-5-2-7-6l-1-2c1-1 2-1 4 1',
  minesVeins: 'M6 4h12l3 5-9 11L3 9zM3 9h18M9 9l3 11 3-11-3-5z',
  minesBlast: 'M5 13h9v8H5zM8 13v8M14 15c4 0 2-6 6-6M20 5v2M17 7l1 1M22 8l-1 1',
  minesNext: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
  mergeDesk: 'M3 3h18v18H3zM12 3v18M3 12h18',
  mergeUndo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3',
  mergeCombo: 'M4 20l5-6 4 3 7-10M15 7h5v5',
  mergeHammer: 'M13 3l7 6-3 3-7-6zM13 9L4 19l2 2 9-10',
  mergeSeeds: 'M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7zM12 14c0-4 3-6 8-6 0 4-3 6-8 6z',
  mergeRescue:
    'M12 21C5 16 3 12 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 7-9 12zM12 10v6M9 13h6',
  mergeGrid: 'M3 3h18v18H3zM8 8h8v8H8zM3 8h5M16 8h5M3 16h5M16 16h5M8 3v5M16 3v5M8 16v5M16 16v5',
  mergeHelper: 'M3 8h12M11 4l4 4-4 4M21 16H9M13 12l-4 4 4 4',
  mergeWild: 'M12 3l3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1z',
  mergeNext: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
  mergeLogic: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z',
  towerDesk: 'M12 3v5M9 8h6v4H9zM6 12h12v4H6zM3 16h18v4H3z',
  towerUndo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3',
  towerGuide: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  towerFlawless:
    'M12 3l2.5 2.5H18V9l2.5 3L18 15v3.5h-3.5L12 21l-2.5-2.5H6V15l-2.5-3L6 9V5.5h3.5zM9 12l2 2 4-4',
  towerGrip: 'M4 15h16v4H4zM6 11h12v4H6zM12 8V3M9 5l3-2 3 2',
  towerPeg: 'M3 20h18M5 20V6M10 20V6M15 20V6M20 20V6',
  towerHelper: 'M4 20h16M7 20v-6h4M17 20V9M7 9c0-4 9-6 10-1M14 6l3 3 3-3',
  towerLoose: 'M4 12h16v4H4zM8 16h8v4H8zM12 9V3M9 6l3 3 3-3',
  towerNext: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
}
