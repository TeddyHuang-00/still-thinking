import type { Theme } from '../types'
import MinesCell from './MinesCell.svelte'
import Stamp from './Stamp.svelte'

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
      games: { mines: { accent: '#0000cc', onAccent: '#ffffff' } },
    },
    dark: {
      background: '#000000',
      surface: '#000000',
      text: '#ffffff',
      textSoft: '#cccccc',
      line: '#444444',
      danger: '#ff9999',
      games: { mines: { accent: '#99bbff', onAccent: '#000000' } },
    },
  },
  skins: { minesCell: MinesCell, stamp: Stamp },
  terms: { light: 'Light', dark: 'Dark' },
}

export default plain
