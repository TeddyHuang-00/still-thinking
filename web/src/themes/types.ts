import type { Component } from 'svelte'
import type { GameId } from '../engine/protocol'
import type { Cell } from '../games/mines/cell'
import type { Face } from '../games/nonogram/squares'
import type { Language } from '../text/speech.svelte'

/**
 * A theme is everything that may differ between looks. Code outside
 * `src/themes` must not assume paper, ink or any particular colour: it uses the
 * CSS variables made from these tokens (see `cssVariables`), the skins and the
 * terms.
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
  /**
   * What runs down both sides of the page where there is room, as the image and size
   * of a CSS background that repeats downwards.
   */
  edge?: Record<Mode, string>
  palettes: Record<Mode, Palette>
  skins: Skins
  /** In every language */
  terms: Record<Language, Terms>
}

export type Mode = 'light' | 'dark'

export interface Palette {
  background: string
  /** Open cells, fields and dialogs */
  surface: string
  text: string
  textSoft: string
  line: string
  danger: string
  /** Each game has its own colour, and one that is readable on top of it. */
  games: Record<GameId, { accent: string; onAccent: string }>
}

export interface Skins {
  /**
   * Fills one square. It is drawn inside a button, so it can react to the
   * button's hover, press and focus. Changes should show at once: the board lets
   * them appear in a wave.
   */
  minesCell: Component<{ cell: Cell }>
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
   * looks to the right.
   */
  snake: {
    body: Component<{ way: string }>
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
   * of rubber.
   */
  pipesTile: Component<{ ends: number; wet: boolean; source: boolean; loose: boolean }>
  /** Fills one square of a Nonogram, whose board may be `done` and only a picture. */
  nonogramSquare: Component<{ face: Face; done: boolean }>
  /**
   * Draws an achievement, 5.5 by 6.5 rem large and in the colour of `--ink`. Its `face`
   * is a very short text. Those still to come should look like empty places.
   */
  award: Component<{ face: string; got: boolean }>
  /** Marks a finished board. It may wait for `--stamp-delay` to let a last move end. */
  stamp: Component<{ text: string }>
}

/** Wording that belongs to the theme's fiction. */
export interface Terms {
  light: string
  dark: string
  /** The page about acclaim and talents */
  progress: string
  /** One playthrough between two resets */
  edition: (number: number) => string
  newEdition: string
  /** Many of them, up to the big reset. */
  volume: (number: number) => string
  newVolume: (number: number) => string
}
