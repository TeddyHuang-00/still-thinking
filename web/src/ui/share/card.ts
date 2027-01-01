/** A picture for others, in the look of the current theme. It gives nothing away. */
import { readCell } from '../../games/mines/cell'

export const WIDTH = 1200
export const HEIGHT = 630

const MARGIN = 72
const BOARD = 426
/** Larger boards show their middle. */
const MOST = 12
/** Fall back to the local font if a download never finishes. */
const FONT_WAIT_MS = 1500

export interface Facts {
  title: string
  /** For those who have no numbers yet. */
  slogan: readonly string[]
  /** Large numbers and what they count, the most telling one first. */
  numbers: [number: string, about: string][]
  address: string
  board: { cells: string; width: number; height: number }
}

const FLAG = 'M7 3v18M7 4l11 4-11 5'

/** A browser can refuse a canvas or its export. Links are still available. */
export async function draw(canvas: HTMLCanvasElement, facts: Facts, signal: AbortSignal) {
  try {
    return await paint(canvas, facts, signal)
  } catch {
    return null
  }
}

async function paint(canvas: HTMLCanvasElement, facts: Facts, signal: AbortSignal) {
  const pen = canvas.getContext('2d')
  if (!pen) return null
  const look = getComputedStyle(document.documentElement)
  const token = (name: string) => look.getPropertyValue(`--${name}`).trim()
  const [display, body] = [token('font-display'), token('font-body')]
  const [background, surface, text, soft, line, outline, accent] = [
    'background',
    'surface',
    'text',
    'text-soft',
    'line',
    'outline',
    'mines-accent',
  ].map(token) as [string, string, string, string, string, string, string]
  const round = Math.min(parseFloat(token('radius')) * 2 || 0, 28)

  const words = [facts.title, facts.address, ...facts.slogan, ...facts.numbers.flat()].join('')
  // The page may not have needed all of its fonts so far.
  const fonts = Promise.all(
    [`900 90px ${display}`, `700 90px ${display}`, `600 30px ${body}`].map((font) =>
      document.fonts.load(font, words),
    ),
  ).catch(() => {})
  let timer: ReturnType<typeof setTimeout>
  const fallback = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, FONT_WAIT_MS)
  })
  await Promise.race([fonts, fallback]).finally(() => clearTimeout(timer))
  if (signal.aborted) return null

  const write = (words: string, x: number, y: number, font: string, colour: string) => {
    pen.font = font
    pen.fillStyle = colour
    pen.fillText(words, x, y)
    return pen.measureText(words).width
  }

  /** As large as it can be without getting wider than its room. */
  const fitted = (words: string, size: number, room: number, font: string) => {
    pen.font = `${size}px ${font}`
    return Math.min(size, (size * room) / pen.measureText(words).width)
  }

  pen.textBaseline = 'alphabetic'
  pen.fillStyle = background
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  pen.strokeStyle = outline
  pen.lineWidth = 6
  pen.beginPath()
  pen.roundRect(24, 24, WIDTH - 48, HEIGHT - 48, round)
  pen.stroke()

  // The title, with its three dots
  const end = MARGIN + write(facts.title, MARGIN, 136, `900 62px ${display}`, text)
  for (const [at, alpha] of [0.35, 0.65, 1].entries()) {
    pen.globalAlpha = alpha
    pen.fillStyle = text
    pen.fillRect(end + 14 + at * 20, 125, 11, 11)
  }
  pen.globalAlpha = 1

  const room = WIDTH - 3 * MARGIN - BOARD
  const [first, ...others] = facts.numbers
  if (first) {
    const size = fitted(first[0], 150, room, display)
    write(first[0], MARGIN - 4, 318, `700 ${size}px ${display}`, text)
    write(first[1], MARGIN, 372, `600 36px ${body}`, soft)
  }
  if (!first) {
    facts.slogan.forEach((line, at) => {
      write(line, MARGIN, 250 + at * 52, `600 ${fitted(line, 36, room, body)}px ${body}`, soft)
    })
  }
  others.forEach(([number, about], at) => {
    const x = MARGIN + (at * room) / 2
    write(number, x, 462, `700 ${fitted(number, 46, room / 2 - 24, display)}px ${display}`, text)
    write(about, x, 501, `600 ${fitted(about, 29, room / 2 - 24, body)}px ${body}`, soft)
  })
  write(facts.address, MARGIN, 562, `600 ${fitted(facts.address, 28, room, body)}px ${body}`, soft)

  // The board on the player's desk
  const { cells, width, height } = facts.board
  const [columns, rows] = [Math.min(width, MOST), Math.min(height, MOST)]
  const [left, top] = [(width - columns) >> 1, (height - rows) >> 1]
  const size = Math.floor(BOARD / Math.max(columns, rows))
  const x = WIDTH - MARGIN - (BOARD + size * columns) / 2
  const y = (HEIGHT - size * rows) / 2
  pen.fillStyle = line
  pen.fillRect(x - 5, y - 5, size * columns + 10, size * rows + 10)
  pen.textAlign = 'center'
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cell = readCell(cells[(top + row) * width + left + column]!)
      const [cx, cy] = [x + column * size, y + row * size]
      const open = cell.kind === 'open'
      pen.fillStyle = surface
      pen.fillRect(cx + 1, cy + 1, size - 2, size - 2)
      if (open) {
        if (cell.near === 0) continue
        write(
          String(cell.near),
          cx + size / 2,
          cy + size * 0.7,
          `700 ${size * 0.58}px ${body}`,
          text,
        )
        continue
      }
      pen.globalAlpha = cell.kind === 'covered' ? 0.5 : 1
      pen.fillStyle = accent
      pen.fillRect(cx + 1, cy + 1, size - 2, size - 2)
      pen.globalAlpha = 1
      if (cell.kind === 'covered') continue
      pen.save()
      pen.translate(cx + size * 0.18, cy + size * 0.18)
      pen.scale((size * 0.64) / 24, (size * 0.64) / 24)
      pen.strokeStyle = pen.fillStyle = token('mines-on-accent')
      pen.lineWidth = 3
      const mark = new Path2D(cell.kind === 'flag' ? FLAG : 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z')
      pen.fill(mark)
      pen.stroke(mark)
      pen.restore()
    }
  }
  pen.textAlign = 'start'
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
}
