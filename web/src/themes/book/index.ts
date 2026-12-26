import '@fontsource-variable/besley/wght.css'
import '@fontsource-variable/libre-franklin/wght.css'
import type { Theme } from '../types'
import MinesCell from './MinesCell.svelte'
import Stamp from './Stamp.svelte'

/** A printed puzzle book: newsprint, black ink and one spot colour per game. */
const book: Theme = {
  id: 'book',
  fonts: {
    display: "'Besley Variable', 'Rockwell', 'Georgia', serif",
    body: "'Libre Franklin Variable', 'Franklin Gothic Book', 'Arial', sans-serif",
  },
  shape: { radius: '3px', line: '1px', frame: '3px' },
  palettes: {
    light: {
      background: '#e9ece8',
      surface: '#f9faf7',
      text: '#1b222e',
      textSoft: '#525b68',
      line: '#aeb5b1',
      danger: '#b0261f',
      games: { mines: { accent: '#0a6b5a', onAccent: '#ffffff' } },
    },
    dark: {
      background: '#141922',
      surface: '#1c232e',
      text: '#e8eae5',
      textSoft: '#a7afba',
      line: '#46505f',
      danger: '#ff8b7b',
      games: { mines: { accent: '#5cc7ae', onAccent: '#0d1714' } },
    },
  },
  skins: { minesCell: MinesCell, stamp: Stamp },
  terms: { light: 'Day edition', dark: 'Night edition' },
}

export default book
