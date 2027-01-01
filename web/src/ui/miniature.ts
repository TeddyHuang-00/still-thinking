import type { GameId } from '../engine/protocol'
import type { Cell } from '../games/mines/cell'
import type { Theme } from '../themes/types'

/** A board of squares, each with a number that says what is on it. */
export interface Squares {
  columns: number
  keys: number[]
}

/** The boards of the bots as they are drawn: squares, or the disks on each peg from below. */
export type Picture = Squares | { pegs: number[][] }

/** What is on one square of a court. The ends are those of the snake: 1 is up, 2 right, 4 down and 8 left. */
export interface SnakePart {
  ends: number
  head: boolean
  food: boolean
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/**
 * How a theme draws the boards of the bots. Every function gets a pen for one square of
 * 10 by 10, on top of the board. It is called once for all squares that look the same.
 */
export interface Miniatures {
  /** The board itself, where each of the squares is 10 by 10. The pen may go a little beyond. */
  board: (pen: Pen, game: GameId, columns: number, rows: number, look: number) => void
  /** How many different boards there are, if not all look the same. */
  looks?: number
  /** Room for the edge of a board, as a share of a miniature. */
  edge: number
  mines: (pen: Pen, cell: Cell) => void
  /** `power` is missing for a wild tile. */
  merge: (pen: Pen, power?: number) => void
  sudoku: (pen: Pen, digit: number, given: boolean) => void
  nonogram: (pen: Pen, ink: boolean) => void
  pipes: (pen: Pen, ends: number, wet: boolean) => void
  snake: (pen: Pen, part: SnakePart) => void
  /** The colours of arrows, whose shape is the same as on the board. */
  arrows: { line: string; inside?: string }
  /** Here everything is 100 by 100. */
  tower: {
    peg: (pen: Pen, x: number) => void
    floor: (pen: Pen) => void
    disk: (pen: Pen, box: Box, disk: number) => void
  }
}

type Paint = string | CanvasGradient

interface Line {
  cap?: CanvasLineCap
  join?: CanvasLineJoin
  dash?: number[]
  alpha?: number
}

/** Draws in a space of its own, with colours and letters of the theme. */
export class Pen {
  constructor(
    readonly context: CanvasRenderingContext2D,
    /** How many pixels a square has. Below a dozen, details turn into dirt. */
    readonly pixels: number,
    readonly colours: Colours,
  ) {}

  /** Whether there is room for digits and signs. */
  get fine() {
    return this.pixels >= 12
  }

  /** A length in whole pixels, which keeps edges sharp. */
  whole(length: number, least = 0) {
    const unit = this.pixels / 10
    return Math.max(least, Math.round(length * unit)) / unit
  }

  #use(alpha: number, draw: () => void) {
    this.context.globalAlpha = alpha
    draw()
    this.context.globalAlpha = 1
  }

  /** From the top to the bottom of a square or some other box, and a little to the right. */
  shade(stops: string[], { x, y, width, height } = { x: 0, y: 0, width: 10, height: 10 }) {
    const paint = this.context.createLinearGradient(
      x,
      y,
      x + Math.min(width, height) * 0.3,
      y + height,
    )
    stops.forEach((stop, at) => paint.addColorStop(at / (stops.length - 1), this.colours.of(stop)))
    return paint
  }

  #paint = (paint: Paint) => (typeof paint === 'string' ? this.colours.of(paint) : paint)

  fill(path: string | Path2D, paint: Paint, alpha = 1) {
    this.context.fillStyle = this.#paint(paint)
    const shape = typeof path === 'string' ? new Path2D(path) : path
    this.#use(alpha, () => this.context.fill(shape))
  }

  line(path: string | Path2D, paint: Paint, width: number, options: Line = {}) {
    const { cap = 'butt', join = 'round', dash = [], alpha = 1 } = options
    const { context } = this
    context.strokeStyle = this.#paint(paint)
    context.lineWidth = width
    context.lineCap = cap
    context.lineJoin = join
    context.setLineDash(dash)
    const shape = typeof path === 'string' ? new Path2D(path) : path
    this.#use(alpha, () => context.stroke(shape))
  }

  box({ x, y, width, height }: Box, paint: Paint, round = 0, alpha = 1) {
    const shape = new Path2D()
    shape.roundRect(x, y, width, height, round)
    this.fill(shape, paint, alpha)
  }

  /** The whole square but for a gap around it. */
  square(gap: number, paint: Paint, round = 0, alpha = 1) {
    const inset = this.whole(gap)
    this.box(
      { x: inset, y: inset, width: 10 - 2 * inset, height: 10 - 2 * inset },
      paint,
      round,
      alpha,
    )
  }

  dot(x: number, y: number, radius: number, paint: Paint, alpha = 1) {
    const shape = new Path2D()
    shape.arc(x, y, radius, 0, 2 * Math.PI)
    this.fill(shape, paint, alpha)
  }

  words(
    words: string | number,
    size: number,
    paint: Paint,
    {
      weight = 700,
      font = 'display',
      x = 5,
      y = 5,
    }: { weight?: number; font?: 'display' | 'body'; x?: number; y?: number } = {},
  ) {
    const { context } = this
    context.font = `${weight} ${size}px ${this.colours.fonts[font]}`
    context.textAlign = 'center'
    context.textBaseline = 'alphabetic'
    context.fillStyle = this.#paint(paint)
    // Digits are as high as capital letters, and the middle of these is what counts.
    const { actualBoundingBoxAscent: above, actualBoundingBoxDescent: below } = context.measureText(
      String(words),
    )
    context.fillText(String(words), x, y + (above - below) / 2)
  }

  /** Everything that is drawn moves and turns. */
  apart(x: number, y: number, draw: () => void, angle = 0, scale = 1) {
    const { context } = this
    context.save()
    context.translate(x, y)
    context.rotate(angle)
    context.scale(scale, scale)
    draw()
    context.restore()
  }
}

/** Finds out what the colours of a theme are, such as `var(--text)` or a mixture of some. */
export class Colours {
  readonly #known = new Map<string, string>()
  readonly fonts: { display: string; body: string }

  constructor(readonly place: HTMLElement) {
    const style = getComputedStyle(place)
    const font = (name: string) => style.getPropertyValue(`--font-${name}`)
    this.fonts = { display: font('display'), body: font('body') }
  }

  of(colour: string): string {
    const known = this.#known.get(colour)
    if (known) return known
    const { style } = this.place
    style.color = colour
    const found = getComputedStyle(this.place).color
    style.color = ''
    this.#known.set(colour, found)
    return found
  }
}

/** Where the lines of a pipe, a snake or an arrow leave a square on each side. */
const doors = ['5 0', '10 5', '5 10', '0 5'] as const
const sides = [0, 1, 2, 3] as const
export const openSides = (ends: number) => sides.filter((side) => ends & (1 << side))

/** From one side to the next, or from the only one to the middle. */
export function way(ends: number): string {
  const [first, second, ...more] = openSides(ends)
  if (first === undefined) return ''
  const start = `M${doors[first]}L5 5`
  if (second === undefined) return start
  return `${start}L${doors[second]}${more.map((side) => `M5 5L${doors[side]}`).join('')}`
}

const OUT = 16

/** An arrow has the same shape as in the theme, where a square is 1 by 1. */
function arrow(pen: Pen, key: number, { arrow }: Theme['skins'], colours: Miniatures['arrows']) {
  const ends = key % OUT
  const { width, corners, head, inside } = arrow
  const join = corners === 'round' ? 'round' : 'miter'
  const cap = corners === 'round' ? 'round' : 'square'
  const angle = ((openSides(ends)[0]! + 2) % 4) * (Math.PI / 2)
  const shape = new Path2D(head)
  const layer = (paint: string, thick: number, tip: Path2D) => {
    if (thick) pen.line(way(ends), paint, thick * 10, { cap: key & OUT ? 'butt' : cap, join })
    if (key & OUT) pen.apart(5, 5, () => pen.fill(tip, paint), angle, 10)
  }
  // Thin lines would vanish between the pixels.
  layer(colours.line, Math.max(width, 2.2 / pen.pixels), shape)
  if (inside && colours.inside && pen.pixels > 8) {
    layer(colours.inside, inside.width, new Path2D(inside.head))
  }
}

const EDGE = 100

/** Canvases begin with a size of their own, which may be right in one direction already. */
function fit(canvas: HTMLCanvasElement, size: number) {
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size
}

/** Draws the boards of bots in some theme, and remembers how each square looks. */
export class Miniaturist {
  readonly #squares = new Map<string, HTMLCanvasElement>()
  /** What each canvas shows. */
  readonly #shown = new WeakMap<HTMLCanvasElement, { layout: string; keys: number[] }>()

  constructor(
    readonly theme: Theme,
    readonly miniatures: Miniatures,
    readonly game: GameId,
    readonly read: (key: number) => unknown,
    readonly colours: Colours,
  ) {}

  /** Keep just the latest resolution of each picture during a resize. */
  #once(name: string, size: number, draw: (context: CanvasRenderingContext2D) => void) {
    const kept = this.#squares.get(name)
    if (kept?.width === size) return kept
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    draw(canvas.getContext('2d')!)
    this.#squares.set(name, canvas)
    return canvas
  }

  #square(key: number, pixels: number) {
    return this.#once(String(key), pixels, (context) => {
      context.scale(pixels / 10, pixels / 10)
      const pen = new Pen(context, pixels, this.colours)
      const { miniatures } = this
      const each = this.read(key)
      switch (this.game) {
        case 'mines':
          return miniatures.mines(pen, each as Cell)
        case 'merge':
          return key === 0 ? undefined : miniatures.merge(pen, each as number | undefined)
        case 'sudoku':
          return key === 0 ? undefined : miniatures.sudoku(pen, key % 10, key > 10)
        case 'nonogram':
          return miniatures.nonogram(pen, key === 1)
        case 'pipes':
          return miniatures.pipes(pen, key % OUT, key >= OUT)
        case 'snake':
          return key === 0 ? undefined : miniatures.snake(pen, each as SnakePart)
        case 'arrows':
          return key === 0 ? undefined : arrow(pen, key, this.theme.skins, miniatures.arrows)
      }
    })
  }

  /** `at` is the number of the bot, for boards that don't all look the same. */
  draw(canvas: HTMLCanvasElement, picture: Picture, size: number, at = 0) {
    if ('pegs' in picture) this.#stack(canvas, picture.pegs, size)
    else this.#lay(canvas, picture, size, at % (this.miniatures.looks ?? 1))
  }

  #lay(canvas: HTMLCanvasElement, { columns, keys }: Squares, size: number, look: number) {
    const rows = keys.length / columns
    const edge = Math.max(1, Math.round(this.miniatures.edge * size))
    // Draw at least one pixel per square even if the browser has to scale it down.
    const across = Math.max(columns, rows)
    size = Math.max(size, across + 2 * edge)
    const pixels = Math.floor((size - 2 * edge) / across)
    const [width, height] = [pixels * columns, pixels * rows]
    const [left, top] = [Math.floor((size - width) / 2), Math.floor((size - height) / 2)]
    const board = this.#once(`board ${columns} ${rows} ${look}`, size, (context) => {
      context.translate(left, top)
      context.scale(pixels / 10, pixels / 10)
      const pen = new Pen(context, pixels, this.colours)
      this.miniatures.board(pen, this.game, columns, rows, look)
    })

    const layout = `${size} ${columns} ${rows}`
    let shown = this.#shown.get(canvas)
    const context = canvas.getContext('2d')!
    if (shown?.layout !== layout) {
      fit(canvas, size)
      context.clearRect(0, 0, size, size)
      context.drawImage(board, 0, 0)
      shown = { layout, keys: [] }
      this.#shown.set(canvas, shown)
    }
    keys.forEach((key, at) => {
      const before = shown.keys[at]
      if (key === before) return
      const x = left + (at % columns) * pixels
      const y = top + Math.floor(at / columns) * pixels
      if (before !== undefined) {
        context.clearRect(x, y, pixels, pixels)
        context.drawImage(board, x, y, pixels, pixels, x, y, pixels, pixels)
      }
      context.drawImage(this.#square(key, pixels), x, y)
    })
    shown.keys = keys
  }

  #stack(canvas: HTMLCanvasElement, pegs: number[][], size: number) {
    const keys = pegs.flatMap((disks) => [0, ...disks])
    const shown = this.#shown.get(canvas)
    const layout = String(size)
    if (shown?.layout === layout && shown.keys.join() === keys.join()) return
    this.#shown.set(canvas, { layout, keys })

    fit(canvas, size)
    const context = canvas.getContext('2d')!
    context.setTransform(size / EDGE, 0, 0, size / EDGE, 0, 0)
    context.clearRect(0, 0, EDGE, EDGE)
    const pen = new Pen(context, size / 10, this.colours)
    const { peg, floor, disk: draw } = this.miniatures.tower
    const tallest = Math.max(...pegs.flat())
    const room = EDGE / pegs.length
    const height = pen.whole(Math.min(80 / tallest, 11), 1)
    const ground = pen.whole(93)
    pegs.forEach((_, at) => peg(pen, pen.whole((at + 0.5) * room)))
    floor(pen)
    pegs.forEach((disks, at) =>
      disks.forEach((disk, level) => {
        const width = pen.whole(room * (0.28 + (0.68 * disk) / tallest))
        const x = pen.whole((at + 0.5) * room - width / 2)
        const y = ground - (level + 1) * height
        draw(pen, { x, y, width, height: height - pen.whole(0.4, height > 3 ? 1 : 0) }, disk)
      }),
    )
  }
}
