import './look.css'
import './guests.css'
import Desk from '../../shell/Desk.svelte'
import { cursor } from '../options'
import pixelJp from './fonts/pixel-jp.woff2?url'
import pixelKr from './fonts/pixel-kr.woff2?url'
import pixelSc from './fonts/pixel-sc.woff2?url'
import symbols from './fonts/symbols.woff2?url'
import vt323 from './fonts/vt323.woff2?url'
import type { Palette, Theme } from '../types'
import Award from './Award.svelte'
import Frame from './Frame.svelte'
import MergeTile from './MergeTile.svelte'
import MinesCell from './MinesCell.svelte'
import NonogramSquare from './NonogramSquare.svelte'
import PipesTile from './PipesTile.svelte'
import SnakeBody from './SnakeBody.svelte'
import SnakeFood from './SnakeFood.svelte'
import SnakeHead from './SnakeHead.svelte'
import Stamp from './Stamp.svelte'
import SudokuDigit from './SudokuDigit.svelte'
import TowerDisk from './TowerDisk.svelte'

const FONT =
  "'Still Thinking Screen', var(--font-letters), 'Courier New', 'SimSun', 'Noto Sans Mono CJK SC', monospace"

/** A tube has a single colour, so games differ only by what they show. */
function tube(accent: string, onAccent: string, rest: Omit<Palette, 'games' | 'scheme'>): Palette {
  const colours = { accent, onAccent }
  const games = {
    mines: colours,
    merge: colours,
    tower: colours,
    snake: colours,
    sudoku: colours,
    pipes: colours,
    nonogram: colours,
    arrows: colours,
  }
  return { scheme: 'dark', ...rest, games }
}

/** A terminal of half a century ago: one screen of characters, and keys with numbers. */
const crt: Theme = {
  id: 'crt',
  fonts: { display: FONT, body: FONT },
  shape: { radius: '0px', line: '1px', frame: '2px' },
  palettes: {
    green: tube('#7dffab', '#021207', {
      background: '#020905',
      surface: '#04120a',
      text: '#3df07f',
      textSoft: '#28b45d',
      line: '#125a2e',
      outline: '#28b45d',
      danger: '#e4ffed',
    }),
    amber: tube('#ffd073', '#160b00', {
      secret: 'amber',
      background: '#0a0500',
      surface: '#140b02',
      text: '#ffae33',
      textSoft: '#c68225',
      line: '#5f3d0d',
      outline: '#c68225',
      danger: '#fff3dc',
    }),
  },
  usual: () => 'green',
  options: {
    scanlines: { is: 'switch', usual: () => true },
    corners: { is: 'switch', usual: () => true },
    glow: { is: 'amount', usual: () => 0.5 },
    cursor,
  },
  layout: { frame: Frame, desk: Desk, panes: true },
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    arrow: {
      width: 0.26,
      corners: 'miter',
      // Made of large dots
      head: 'M-0.08 -0.45H0.08V-0.3H0.2V-0.15H0.32V0H0.44V0.15H-0.44V0H-0.32V-0.15H-0.2V-0.3H-0.08z',
    },
    award: Award,
    stamp: Stamp,
  },
  letters: {
    zh: { family: "'Still Thinking Pixels SC'", files: [pixelSc] },
    ja: { family: "'Still Thinking Pixels JP'", files: [pixelJp] },
    ko: { family: "'Still Thinking Pixels KR'", files: [pixelKr] },
  },
  files: () => [symbols, vt323],
  miniatures: () => import('./miniatures'),
}

export default crt
