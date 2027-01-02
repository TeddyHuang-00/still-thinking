/** A picture for others, in the look of the current theme. It gives nothing away. */
import type { MinesView } from '../../engine/protocol'
import { picture, read } from '../../games/mines/picture'
import type { Theme } from '../../themes/types'
import { Colours, Miniaturist } from '../miniature'

export const WIDTH = 1200
export const HEIGHT = 630

const MARGIN = 72
const BOARD = 426
/** Leave just the sharing links if the theme's artwork never arrives. */
const ART_WAIT_MS = 15_000
/** Fall back to the local font if a download never finishes. */
const FONT_WAIT_MS = 1500

export interface Facts {
  title: string
  /** For those who have no numbers yet. */
  slogan: readonly string[]
  /** Large numbers and what they count, the most telling one first. */
  numbers: [number: string, about: string][]
  address: string
  board: Pick<MinesView, 'cells' | 'width' | 'number'>
  turned: boolean
}

async function within<T>(promise: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout>
  const limit = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms)
  })
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer))
}

/** A browser can refuse a canvas or its export. Links are still available. */
export async function draw(
  canvas: HTMLCanvasElement,
  facts: Facts,
  theme: Theme,
  signal: AbortSignal,
) {
  try {
    return await paint(canvas, facts, theme, signal)
  } catch {
    return null
  }
}

async function paint(canvas: HTMLCanvasElement, facts: Facts, theme: Theme, signal: AbortSignal) {
  const pen = canvas.getContext('2d')
  if (!pen) return null
  const look = getComputedStyle(document.documentElement)
  const token = (name: string) => look.getPropertyValue(`--${name}`).trim()
  const [display, body] = [token('font-display'), token('font-body')]
  const background = token('background')
  const text = token('text')
  const soft = token('text-soft')
  const outline = token('outline')
  const round = Math.min(parseFloat(token('radius')) * 2 || 0, 28)

  const words = [facts.title, facts.address, ...facts.slogan, ...facts.numbers.flat()].join('')
  // The page may not have needed all of its fonts so far.
  const fonts = Promise.all(
    [`900 90px ${display}`, `700 90px ${display}`, `600 30px ${body}`].map((font) =>
      document.fonts.load(font, words),
    ),
  ).catch(() => {})
  const [art] = await Promise.all([
    within(theme.miniatures(facts.board.number), ART_WAIT_MS),
    within(fonts, FONT_WAIT_MS),
  ])
  if (signal.aborted || !art) return null

  const room = WIDTH - 3 * MARGIN - BOARD

  /** Measure the actual weight, including any overhang. Pixel fonts may snap
   * to a whole glyph width, so check again after reducing the size. */
  const writer =
    (family: string, weight: number, colour: string) =>
    (line: string, x: number, y: number, size: number, limit = room) => {
      const measure = () => {
        pen.font = `${weight} ${size}px ${family}`
        const { width, actualBoundingBoxRight } = pen.measureText(line)
        return Math.max(width, actualBoundingBoxRight || 0)
      }
      let width = measure()
      while (width > limit && size > 1) {
        size = Math.max(1, Math.min(size - 1, Math.floor((size * limit) / width)))
        width = measure()
      }
      pen.fillStyle = colour
      pen.fillText(line, x, y)
      return x + width
    }
  const title = writer(display, 900, text)
  const number = writer(display, 700, text)
  const label = writer(body, 600, soft)

  pen.textBaseline = 'alphabetic'
  pen.fillStyle = background
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  pen.strokeStyle = outline
  pen.lineWidth = 6
  pen.beginPath()
  pen.roundRect(24, 24, WIDTH - 48, HEIGHT - 48, round)
  pen.stroke()

  // The title, with its three dots
  const dots = 14 + 2 * 20 + 11
  const end = title(facts.title, MARGIN, 136, 62, room - dots)
  for (const [at, alpha] of [0.35, 0.65, 1].entries()) {
    pen.globalAlpha = alpha
    pen.fillStyle = text
    pen.fillRect(end + 14 + at * 20, 125, 11, 11)
  }
  pen.globalAlpha = 1

  const [first, ...others] = facts.numbers
  if (first) {
    number(first[0], MARGIN - 4, 318, 150)
    label(first[1], MARGIN, 372, 36)
  } else {
    facts.slogan.forEach((line, at) => label(line, MARGIN, 250 + at * 52, 36))
  }
  others.forEach(([value, about], at) => {
    const x = MARGIN + (at * room) / 2
    const column = room / 2 - 24
    number(value, x, 462, 46, column)
    label(about, x, 501, 29, column)
  })
  label(facts.address, MARGIN, 562, 28)

  // Use the same artwork as the small boards on the desk, including the current film frame.
  const board = document.createElement('canvas')
  const artist = new Miniaturist(theme, art.miniatures, 'mines', read, new Colours(canvas))
  artist.draw(board, picture(facts.board, facts.turned), BOARD, facts.board.number)
  pen.drawImage(board, WIDTH - MARGIN - BOARD, (HEIGHT - BOARD) / 2)
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
}
