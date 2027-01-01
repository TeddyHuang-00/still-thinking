import type { Upgrade } from '../engine/protocol'
import { live } from '../text/live.svelte'
import type { PageId } from '../engine/games'

export const more =
  'M12 4c4 0 7 1 7 3s-3 3-7 3-7-1-7-3 3-3 7-3zM5 7v5c0 2 3 3 7 3s7-1 7-3V7M5 12v5c0 2 3 3 7 3s7-1 7-3v-5'
export const bot = 'M5 9h14v10H5zM12 9V5M9.5 5h5M9 13v2M15 13v2M2 12v4M22 12v4'
export const quicker = 'M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 13.5l3-3.5M9.5 3h5M12 3v3'

export const learn = 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z'
// A wheel to steer with
export const copilot =
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3.3 10.5L10 11.7M20.7 10.5L14 11.7M12 14v7'
export const larger = 'M3 9h12v12H3zM3 15h12M9 9v12M15 3h6v6M21 3l-5 5'
const ahead = 'M3 3h18v18H3zM3 13h10V3M5.5 8l2 2L11 6'
export const again = 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5'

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
  // Slots for something, and a lock
  password: 'M8 10V7a4 4 0 0 1 8 0v3M3 10h18v10H3zM7 15h.01M12 15h.01M17 15h.01',
  // Two discs, of which one is turned over
  reversi:
    'M8.5 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM16.2 10.2a5.5 5.5 0 1 1-6 6M6 6.5l5 5M8.3 5.6l3.6 3.6M5 8.6l3.5 3.5',
  // The five cells that never stop
  life: 'M9.5 3.5h5v5h-5zM15.5 9.5h5v5h-5zM3.5 15.5h5v5h-5zM9.5 15.5h5v5h-5zM15.5 15.5h5v5h-5z',
  progress:
    'M5 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6.6 7.4l3.8 3.3M6.6 16.6l3.8-3.3M17.4 7.4l-3.8 3.3M17.4 16.6l-3.8-3.3',
}

/** Those in the shop of the first minutes. */
const first = {
  minesYield: more,
  minesCrew: bot,
  minesPace: quicker,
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
} satisfies Partial<Icons>

/** What is missing in them. */
export type LaterIcons = Omit<Icons, keyof typeof first>

type Icons = Record<Upgrade, string>

/** Line drawings for everything in the shop, on a grid of 24 by 24. */
export const [icons, setIcons] = live<Icons>(first as Partial<Icons> as Icons)

/** Fetches the icons for later pages. Until then, their places are empty. */
let loading: Promise<void> | undefined
export function needIcons() {
  return (loading ??= import('./icons-later').then(
    (module) => setIcons({ ...first, ...module.default }),
    (error) => {
      loading = undefined
      throw error
    },
  ))
}
