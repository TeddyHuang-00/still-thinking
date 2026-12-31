import '../cosy/fonts.css'
import '../cosy/look.css'
import './fonts.css'
import './look.css'
import './guests.css'
import { atlasOf, facesOf } from '../../cast/art'
import type { HostId } from '../../cast/hosts'
import { program } from '../../cast/player'
import { roomOf } from '../../cast/rooms'
import { serifs } from '../book/letters'
import { BODY } from '../cosy'
import nunito from '../cosy/fonts/nunito.woff2?url'
import { palettesFor } from '../hosted/colours'
import { hostOption, talkOption } from '../hosted/options'
import type { Theme } from '../types'
import Award from './Award.svelte'
import Channel from './Channel.svelte'
import Desk from './Desk.svelte'
import italic from './fonts/cormorant-italic.woff2?url'
import upright from './fonts/cormorant.woff2?url'
import Frame from './Frame.svelte'
import Greeting from './Greeting.svelte'
import MergeTile from './MergeTile.svelte'
import MinesCell from './MinesCell.svelte'
import NonogramSquare from './NonogramSquare.svelte'
import { palette } from './palettes'
import PipesTile from './PipesTile.svelte'
import SnakeBody from './SnakeBody.svelte'
import SnakeFood from './SnakeFood.svelte'
import SnakeHead from './SnakeHead.svelte'
import Stamp from './Stamp.svelte'
import SudokuDigit from './SudokuDigit.svelte'
import TowerDisk from './TowerDisk.svelte'

/** Whoever is there until the player picks somebody. */
const FIRST: HostId = 'claudia'

/** A visual novel, in which every game is a chapter, and somebody tells it. */
const novel: Theme = {
  id: 'novel',
  fonts: {
    display: "'Still Thinking Cormorant', var(--font-letters), 'Georgia', serif",
    body: BODY,
  },
  shape: { radius: '0px', line: '1px', frame: '0px' },
  ...palettesFor(FIRST, palette),
  styledBy: 'host',
  usual: (device) => device,
  options: {
    host: hostOption(FIRST),
    talk: talkOption,
    paper: { is: 'choice', of: ['solid', 'sheer'], usual: () => 'solid' },
  },
  layout: { frame: Frame, desk: Desk, channel: Channel, greeting: Greeting },
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    arrow: {
      width: 0.2,
      corners: 'miter',
      head: 'M0 -0.46Q0.06 -0.1 0.3 0.12Q0.1 0.06 0 0.14Q-0.1 0.06 -0.3 0.12Q-0.06 -0.1 0 -0.46Z',
    },
    award: Award,
    stamp: Stamp,
  },
  letters: serifs,
  files: (option) => {
    const id = option('host') as HostId
    const night = matchMedia('(prefers-color-scheme: dark)').matches
    const all = [upright, italic, nunito, program, atlasOf(id), facesOf(id)]
    return [...all, roomOf(id, 'page', night)]
  },
  miniatures: () => import('./miniatures'),
}

export default novel
