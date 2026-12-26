import type { Theme } from '../types'
import MergeTile from './MergeTile.svelte'
import MinesCell from './MinesCell.svelte'
import Stamp from './Stamp.svelte'
import TowerDisk from './TowerDisk.svelte'

/**
 * Deliberately unlike the book theme. The tests run the game in it to catch
 * anything that depends on paper, so it isn't offered to players.
 */
const plain: Theme = {
  id: 'plain',
  fonts: { display: 'monospace', body: 'monospace' },
  shape: { radius: '0', line: '2px', frame: '6px' },
  palettes: {
    light: {
      background: '#ffffff',
      surface: '#ffffff',
      text: '#000000',
      textSoft: '#333333',
      line: '#cccccc',
      danger: '#aa0000',
      games: {
        mines: { accent: '#0000cc', onAccent: '#ffffff' },
        merge: { accent: '#880088', onAccent: '#ffffff' },
        tower: { accent: '#006600', onAccent: '#ffffff' },
      },
    },
    dark: {
      background: '#000000',
      surface: '#000000',
      text: '#ffffff',
      textSoft: '#cccccc',
      line: '#444444',
      danger: '#ff9999',
      games: {
        mines: { accent: '#99bbff', onAccent: '#000000' },
        merge: { accent: '#ff99ff', onAccent: '#000000' },
        tower: { accent: '#99ff99', onAccent: '#000000' },
      },
    },
  },
  skins: { minesCell: MinesCell, mergeTile: MergeTile, towerDisk: TowerDisk, stamp: Stamp },
  terms: {
    light: 'Light',
    dark: 'Dark',
    progress: 'Progress',
    edition: (number) => `Run ${number}`,
    newEdition: 'Start a new run',
  },
}

export default plain
