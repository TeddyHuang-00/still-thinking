import '../cosy/look.css'
import './deck.css'
import './fonts.css'
import './look.css'
import './guests.css'
import { facesOf } from '../../cast/art'
import type { HostId } from '../../cast/hosts'
import { filesFor } from '../../cast/player'
import { roomOf } from '../../cast/rooms'
import { BROAD } from '../../cast/shots'
import { letters } from '../cosy'
import { palettesFor } from '../hosted/colours'
import { hostOption, talkOption } from '../hosted/options'
import type { Theme } from '../types'
import Award from './Award.svelte'
import Channel from './Channel.svelte'
import Desk from './Desk.svelte'
import pop from './fonts/pop.woff2?url'
import roundedRu from './fonts/rounded-500-ru.woff2?url'
import boldRu from './fonts/rounded-700-ru.woff2?url'
import heavyRu from './fonts/rounded-800-ru.woff2?url'
import rounded from './fonts/rounded-500.woff2?url'
import bold from './fonts/rounded-700.woff2?url'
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

const BODY = "'Still Thinking Rounded', var(--font-system), sans-serif"
/** Whoever is on air until the player picks somebody. */
const FIRST: HostId = 'whale'

/** A livestream, with somebody who has something to say about everything. */
const stream: Theme = {
  id: 'stream',
  fonts: { display: `'Still Thinking Mochiy', var(--font-letters), ${BODY}`, body: BODY },
  shape: { radius: '12px', line: '2px', frame: '0px' },
  ...palettesFor(FIRST, palette),
  styledBy: 'host',
  usual: (device) => device,
  options: {
    host: hostOption(FIRST),
    talk: talkOption,
    ticker: { is: 'switch', usual: () => true },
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
      width: 0.46,
      corners: 'round',
      head: 'M-0.44 0.12L-0.42 0.02L-0.07 -0.41Q0 -0.47 0.07 -0.41L0.42 0.02L0.44 0.12Q0.42 0.18 0.34 0.18H-0.34Q-0.42 0.18 -0.44 0.12Z',
      inside: { width: 0.26, head: 'M-0.31 0.06L0 -0.33L0.31 0.06Z', sign: '' },
    },
    award: Award,
    stamp: Stamp,
  },
  letters: {
    ...letters,
    ru: { family: "'Still Thinking Rounded'", files: [roundedRu, boldRu, heavyRu] },
  },
  files: (option) => {
    const id = option('host') as HostId
    const night = matchMedia('(prefers-color-scheme: dark)').matches
    const shape = matchMedia(BROAD).matches ? 'room' : 'strip'
    return [pop, rounded, bold, ...filesFor(id), facesOf(id), roomOf(id, shape, night)]
  },
  miniatures: () => import('./miniatures'),
}

export default stream
