import { openSides, way, type Miniatures, type Pen } from '../../ui/miniature'
import { appearance } from '../appearance.svelte'
import { around, fitting, labelOf } from '../miniatures'
import { PHOTOS, roll } from './photos'

const shadow = 'rgb(0 0 0 / 45%)'

/** Pictures as a canvas can draw them. One that is missing leaves its frame dark. */
async function pictures(film: string, only?: number) {
  return Promise.all(
    roll(film).map(async (source, at) => {
      if (only !== undefined && only % PHOTOS !== at) return
      const image = new Image()
      image.src = source
      return image.decode().then(
        () => image,
        () => undefined,
      )
    }),
  )
}

/** A cross or a tick with a wax pencil */
const wax = (pen: Pen, path: string, width: number) =>
  pen.line(path, 'var(--wax)', width, { cap: 'round' })

/** Frames on a film, each taken somewhere else. */
export async function develop(only?: number): Promise<{ miniatures: Miniatures }> {
  const images = await pictures(String(appearance.option('style')), only)

  /** One of the pictures, cut to the shape of a board. */
  function show(pen: Pen, look: number, columns: number, rows: number, veil = 0) {
    const [width, height] = [columns * 10, rows * 10]
    const image = images[look]
    pen.box({ x: 0, y: 0, width, height }, '#14110f')
    if (image) {
      const share = Math.min(image.naturalWidth / width, image.naturalHeight / height)
      const [across, down] = [width * share, height * share]
      const [left, top] = [(image.naturalWidth - across) / 2, (image.naturalHeight - down) / 2]
      pen.context.drawImage(image, left, top, across, down, 0, 0, width, height)
    }
    if (veil) pen.box({ x: 0, y: 0, width, height }, '#0e0806', 0, veil)
  }

  const miniatures: Miniatures = {
    edge: 0,
    looks: PHOTOS,
    board(pen, game, columns, rows, look) {
      const whole = around(pen, columns, rows)
      const thin = 10 / pen.pixels
      switch (game) {
        case 'mines':
          return show(pen, look, columns, rows)
        case 'nonogram':
          return show(pen, look, columns, rows, 0.35)
        case 'arrows':
          return show(pen, look, columns, rows, 0.7)
        case 'merge':
          pen.box(whole, 'var(--album)')
          for (let at = 0; at < columns * rows; at++) {
            const [x, y] = [(at % columns) * 10, Math.floor(at / columns) * 10]
            pen.box({ x: x + 1, y: y + 1, width: 8, height: 8 }, 'var(--corner)', 0, 0.45)
          }
          return
        case 'sudoku': {
          pen.box(whole, 'var(--negative)')
          const wide = { 4: 2, 6: 3, 9: 3 }[columns] ?? 1
          const high = columns / wide
          for (let at = 1; at < columns; at++) {
            const strong = (every: number) => at % every === 0
            const line = (every: number) =>
              strong(every) ? 'var(--edge-soft)' : 'var(--negative-line)'
            pen.box({ x: at * 10 - thin, y: 0, width: thin, height: rows * 10 }, line(wide))
            pen.box({ x: 0, y: at * 10 - thin, width: columns * 10, height: thin }, line(high))
          }
          return
        }
        case 'pipes':
          return pen.box(whole, 'var(--tray)')
        case 'snake':
          return pen.box(whole, 'var(--surface)')
        default:
      }
    },
    mines(pen, cell) {
      const thin = pen.fine ? 10 / pen.pixels : 0
      switch (cell.kind) {
        case 'covered':
        case 'flag':
        case 'wrongFlag': {
          pen.box({ x: 0, y: 0, width: 10, height: 10 }, 'var(--blank-dark)')
          pen.box({ x: 0, y: 0, width: 10 - thin, height: 10 - thin }, 'var(--blank-flat)')
          if (thin) pen.line('M0 10V0H10', 'var(--blank-light)', thin * 2)
          if (cell.kind !== 'covered') wax(pen, 'M2.2 2.4L7.6 7.700M7.7 2.2L2.4 7.800', 1.9)
          if (cell.kind === 'wrongFlag') wax(pen, 'M1 5Q3 4 5 5T9 4', 1.1)
          return
        }
        case 'open':
          if (cell.near === 0) return
          pen.box({ x: 0, y: 0, width: 10, height: 10 }, '#0c0907', 0, 0.5)
          if (pen.fine) return pen.words(cell.near, 7.4, `var(--near-${cell.near})`)
          return pen.dot(5, 5, 1.9, `var(--near-${cell.near})`)
        default:
          pen.box({ x: 0, y: 0, width: 10, height: 10 }, '#0c0907', 0, 0.5)
          pen.dot(5, 5, 3.6, cell.kind === 'exploded' ? '#ffb02e' : '#f7efe6')
          pen.dot(5, 5, 2.3, cell.kind === 'exploded' ? '#3b1206' : '#ff3b2f')
      }
    },
    merge(pen, power) {
      const patch = power ? ((power - 1) % 11) + 1 : 'wild'
      const late = (power ?? 0) > 11
      const gap = pen.whole(0.5)
      const box = { x: gap, y: gap, width: 10 - 2 * gap, height: 10 - 2 * gap }
      pen.box(box, late ? '#1a1715' : 'var(--print)', 0.3)
      const edge = pen.whole(0.7, 0.3)
      pen.box(
        {
          x: gap + edge,
          y: gap + edge,
          width: box.width - 2 * edge,
          height: box.height - edge - pen.whole(1.5),
        },
        power ? `var(--patch-${patch})` : 'var(--wax)',
      )
      const label = labelOf(power)
      pen.words(label, fitting(label, 5.6, 16), `var(--on-patch-${patch})`, { y: 4.6 })
    },
    sudoku(pen, digit, given) {
      pen.words(digit, 7.2, given ? 'var(--edge-print)' : 'var(--pencil)', {
        weight: given ? 700 : 500,
      })
    },
    nonogram(pen, ink) {
      if (ink) return
      const thin = pen.pixels > 8 ? 10 / pen.pixels : 0
      pen.box({ x: 0, y: 0, width: 10, height: 10 }, 'var(--line)')
      pen.box({ x: 0, y: 0, width: 10 - thin, height: 10 - thin }, 'var(--exposed)')
    },
    pipes(pen, ends, wet) {
      const path = way(ends)
      const print = openSides(ends).length === 1
      pen.line(path, 'var(--hose-dark)', 4.6, { cap: 'round' })
      pen.line(path, 'var(--hose)', 3.6, { cap: 'round' })
      pen.line(path, wet ? 'var(--developer)' : 'var(--hose-inside)', 2.2, { cap: 'round' })
      if (!print) return
      pen.box({ x: 1.5, y: 1.2, width: 7, height: 7.6 }, 'var(--hose-dark)', 0.4)
      pen.box({ x: 1.8, y: 1.5, width: 6.4, height: 7 }, 'var(--print)', 0.3)
      pen.box({ x: 2.5, y: 2.2, width: 5, height: 4.6 }, wet ? 'var(--sky)' : 'var(--blank-flat)')
      if (!wet) return
      pen.dot(6, 3.6, 0.8, 'var(--sun)')
      pen.box({ x: 2.5, y: 5.1, width: 5, height: 1.7 }, 'var(--hill)')
    },
    snake(pen, { ends, head, food }) {
      if (food) {
        pen.dot(5, 4.6, 3.8, 'var(--glow-edge)')
        pen.dot(5, 4.6, 3, 'var(--glow)')
        return pen.box({ x: 3.7, y: 7.6, width: 2.6, height: 1.8 }, '#6f6a62', 0.4)
      }
      const path = way(ends)
      pen.line(path, 'var(--strip-edge)', 9)
      pen.line(path, 'var(--strip)', 8)
      if (!head) {
        // Holes on both sides, and one frame in the middle
        pen.line(path, 'var(--hole)', 6.8, { dash: [1.4, 1.1] })
        pen.line(path, 'var(--strip)', 4.8)
        pen.box({ x: 2.8, y: 2.8, width: 4.4, height: 4.4 }, 'var(--frame)', 0.3)
        return pen.box({ x: 4, y: 4, width: 2, height: 2 }, 'var(--frame-light)', 0.3)
      }
      pen.box({ x: 0.5, y: 0.5, width: 9, height: 9 }, '#171412', 1.4)
      pen.box({ x: 1.8, y: 0.5, width: 6.4, height: 9 }, 'var(--tin-1)')
      pen.box({ x: 1.8, y: 6.4, width: 6.4, height: 1.8 }, 'var(--tin-2)')
      pen.dot(3.4, 4, 1.4, '#fffdf6')
      pen.dot(6.6, 4, 1.4, '#fffdf6')
      pen.dot(3.4, 3.7, 0.75, '#171412')
      pen.dot(6.6, 3.7, 0.75, '#171412')
    },
    arrows: { line: 'var(--pencil)' },
    tower: {
      peg: (pen, x) => {
        pen.box({ x: x - 1.3, y: 12, width: 2.6, height: 82 }, 'var(--edge-soft)', 1.2)
      },
      floor: (pen) => pen.box({ x: 0, y: 93, width: 100, height: 5 }, 'var(--edge-soft)', 1),
      disk(pen, box, disk) {
        const even = disk % 2 === 0
        const down = { ...box, width: 0 }
        const round = Math.min(1.6, box.height * 0.3)
        const metal = even
          ? ['#8a847c', '#4b4640', '#5f5952', '#2a2622']
          : ['#fbfbf9', '#c2c3c0', '#dedfdc', '#8d8e8b']
        pen.box(box, pen.shade(metal, down), round)
        const wide = Math.min(box.width * 0.5, 9)
        pen.box(
          { ...box, x: box.x + (box.width - wide) / 2, width: wide },
          `var(--tape-${(disk - 1) % 8})`,
        )
        if (box.height < 3) return
        const thick = Math.max(0.5, box.height * 0.1)
        pen.box({ ...box, y: box.y + box.height * 0.42, height: thick }, shadow, 0, 0.7)
      },
    },
  }
  return { miniatures }
}
