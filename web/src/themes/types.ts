import type { Component, Snippet } from 'svelte'
import type { Feat, GameId, Stock, Surge } from '../engine/protocol'
import type { Cell } from '../games/mines/cell'
import type { Face } from '../games/nonogram/squares'
import type { Language } from '../text/speech.svelte'
import type { Miniatures } from '../ui/miniature'
import type { PageId, Play } from '../engine/games'
import type { Option, Value } from './options'

/**
 * A theme is everything that may differ between looks. Code outside
 * `src/themes` must not assume paper, ink or any particular colour: it uses the
 * CSS variables made from these tokens (see `cssVariables`) and the skins. A theme may
 * also arrange the page in a way of its own.
 */
export interface Theme {
  id: string
  fonts: {
    /** Titles and headings */
    display: string
    /** Everything else */
    body: string
  }
  shape: {
    /** Corner radius of controls */
    radius: string
    /** Thin lines, such as those between cells */
    line: string
    /** The outer edge of a board */
    frame: string
  }
  palettes: Record<string, Palette>
  /**
   * For a theme of several styles: the palettes of all but the usual one, under the same
   * names as above. The option that picks one is called `style`, or else what `styledBy` says.
   */
  styles?: Record<string, Record<string, Palette>>
  styledBy?: string
  /** The palette for players who haven't picked one. */
  usual: (device: Scheme) => string
  /** What players may change about it. */
  options?: Record<string, Option>
  /** How the page is arranged, if not in the usual way. */
  layout?: Layout
  skins: Skins
  /** Letters that only some languages need. */
  letters?: Partial<Record<Language, Letters>>
  /** Everything heavy that is to be there before the page changes. */
  files: (option: (id: string) => Value) => string[]
  /** Small boards for agents and sharing. A single snapshot needs only its own artwork. */
  miniatures: (only?: number) => Promise<{ miniatures: Miniatures }>
}

export interface Letters {
  /** What `--font-letters` stands for, if they have a font of their own. */
  family?: string
  /** Fetches the styles that tell of the font, unless they are always there. */
  load?: () => Promise<unknown>
  /** Of the font, what is to be there before the page changes. */
  files: string[]
}

export type Scheme = 'light' | 'dark'

export interface Palette {
  /** If its letters differ from those of the theme. */
  fonts?: Theme['fonts']
  /** What the browser should make of its own parts, such as scroll bars. */
  scheme: Scheme
  /** Offered only to players with this achievement. */
  secret?: Feat
  /**
   * What runs down both sides of the page where there is room, as the image and size
   * of a CSS background that repeats downwards.
   */
  edge?: string
  background: string
  /** Open cells, fields and dialogs */
  surface: string
  text: string
  textSoft: string
  line: string
  /** Around boards, buttons and dialogs, if not in the colour of the text. */
  outline?: string
  danger: string
  /** Each game has its own colour, and one that is readable on top of it. */
  games: Record<GameId, { accent: string; onAccent: string }>
  /** Variables that only the styles of the theme itself know about, with their dashes. */
  own?: Record<string, string>
}

export interface Layout {
  /** Everything around a page: the title, the navigation, what is in stock. */
  frame: Component<FrameProps>
  /** The page of a game. */
  desk: Component<DeskProps>
  /** Whether the other pages lie in panes too, each with its title. */
  panes?: boolean
  /** What lies around each of the bots' boards. */
  channel?: Component<{ at: number; children: Snippet }>
  /** Somebody who tells what has happened while the player was away. */
  greeting?: Component
}

export interface PageLink {
  id: PageId
  name: string
  /** Something can be bought there, or it is new. */
  hint: boolean
  surge?: Surge
}

/** One of the buttons that are always there. */
export interface Tool {
  id: 'sound' | 'language' | 'report' | 'log' | 'file' | 'menu'
  name: string
  /** For those that are shown as a picture. */
  icon?: string
  hint?: boolean
  press: () => void
}

export interface FrameProps {
  pages: PageLink[]
  page: PageId
  onturn: (page: PageId) => void
  tools: Tool[]
  /** What the player has met so far. Nothing before the game has started. */
  known: (keyof Stock)[]
  /** Whether there is a game to be played, rather than something to be told. */
  playing: boolean
  children: Snippet
}

export interface DeskProps {
  game: Play
  /** The id for the heading. */
  id: string
  name: string
  /** Of the board, counted from the first one ever. */
  number: number
  /** Where the game stands in the works, with the number of the board. */
  place: string
  status: string
  bad: boolean
  /** Whether the bots of this game are plugged in. */
  plugged: boolean
  /** Opens the picture cards. */
  onlearn: () => void
  board: Snippet
  controls: Snippet
  notes: Snippet
  bots: Snippet
  shop: Snippet
  /** What is in the place of the bots, if a game has none but something else. */
  company?: string
}

export interface Skins {
  /**
   * Fills one square. It is drawn inside a button, so it can react to the
   * button's hover, press and focus. Changes should show at once: the board lets
   * them appear in a wave. `spot` is the number of the square on its board, for those
   * that are not all alike.
   */
  minesCell: Component<{ cell: Cell; spot: number }>
  /**
   * Fills one 2048 tile. `power` is the exponent: 1 is a 2, 2 is a 4. It is
   * missing for a wild tile, which merges with others.
   */
  mergeTile: Component<{ power?: number }>
  /** Fills one disk of a tower. Number 1 is the smallest. */
  towerDisk: Component<{ disk: number; tallest: number }>
  /**
   * Draws a snake, in an SVG where each cell of the court is 10 by 10. `body` gets
   * the way along the middle of the cells, in up to three pieces that must not
   * show where they meet. The other two are drawn around the origin, and the head
   * looks to the right. A body of separate parts has them a cell apart, and `parts` says
   * how far the first is from the start of the way. The `court` lies below everything, and knows where the food is.
   */
  snake: {
    court?: Component<{ food: { cell: number; golden: boolean }[]; side: number }>
    body: Component<{ way: string; parts?: number }>
    head: Component
    /** Golden food also gets the share of its time that is left. */
    food: Component<{ golden?: number }>
  }
  /** Draws one digit in the middle of its cell. The puzzle came with the given ones. */
  sudokuDigit: Component<{ digit: number; given: boolean }>
  /**
   * Draws the pipe of one tile, in an SVG of 10 by 10. `ends` has a bit for each side
   * that it leads to: 1 is up, 2 right, 4 down and 8 left. Water should arrive only
   * after `--water-delay`, so that it runs along the pipes. A `loose` piece is made
   * of rubber. A tile turns as a whole, by `--quarters` and with the transition
   * `--turning`, so that something on it can turn back and stay upright.
   */
  pipesTile: Component<{ ends: number; wet: boolean; source: boolean; loose: boolean }>
  /** Fills one square of a Nonogram, whose board may be `done` and only a picture. */
  nonogramSquare: Component<{ face: Face; done: boolean }>
  /**
   * How arrows look, where each cell is 1 by 1. The `head` is a path around the middle
   * of its cell and points up. What is `inside` makes it hollow: it is drawn over the
   * rest in the colour `--inside`, with a dot in each cell and a sign on the head.
   */
  arrow: {
    width: number
    corners: 'round' | 'miter'
    head: string
    inside?: { width: number; head: string; sign: string }
    /** Whether it throws a shadow in the colour `--shade`, which should not be see-through. */
    shade?: boolean
  }
  /**
   * Draws an achievement, 5.5 by 6.5 rem large and in the colour of `--ink`. Its `face`
   * is a very short text. Those still to come should look like empty places.
   */
  award: Component<{ face: string; got: boolean }>
  /** Marks a finished board. It may wait for `--stamp-delay` to let a last move end. */
  stamp: Component<{ text: string }>
}

/** What the parts of a theme are called. The words are with those of the menu. */
export interface Names {
  palettes: Record<string, string>
  /** What can be changed about it, and the names of all answers if there are some. */
  options?: Record<string, { name: string; of?: Record<string, string> }>
  /** What the parts of its own layout are called, where that is more than decoration. */
  panes?: Record<string, string | string[]>
}
