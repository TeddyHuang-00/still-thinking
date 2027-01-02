/**
 * The pictures of the hosts as players get them. Those in the repository are large and hardly
 * compressed. These are smaller, and made from them whenever the game is built.
 */
import { createHash } from 'node:crypto'
import { globSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { basename, dirname } from 'node:path'
import sharp from 'sharp'
import type { Rig } from './src/cast/pkg/puppet'
import { at, making, Store, versionOf, web, write } from './making.ts'

/** Lines keep their colours, unlike in WebP. More effort takes much longer and saves little. */
const FORMAT = { quality: 70, effort: 3, chromaSubsampling: '4:4:4' } as const

/** What is made of a picture, by its name: files, and how large they are in comparison. */
const copies: Record<string, Record<string, number>> = {
  // Most screens show nobody so large that they need all of it.
  atlas: { 'atlas-small': 0.25, atlas: 0.5, 'atlas-fine': 1 },
  props: { props: 0.5 },
}

/**
 * How far rooms are out of focus, by their shape, in pixels. Like in front of a camera, only the
 * host is sharp. It also keeps fine lines from flickering where a room is shown much smaller.
 */
const blurs: Record<string, number> = { room: 2, strip: 2, page: 1.6 }

const inputs = () => globSync('src/cast/art/*/{*.avif,rig.json}', { cwd: web }).sort()
const store = new Store('pictures', 'avif')

async function shrink(source: Buffer, share: number, blur?: number): Promise<Buffer> {
  if (blur) return sharp(source).blur(blur).avif(FORMAT).toBuffer()
  if (share === 1) return sharp(source).avif(FORMAT).toBuffer()
  const { width, height } = await sharp(source).metadata()
  const size = { width: Math.round(width * share), height: Math.round(height * share) }
  return sharp(source)
    .resize({ ...size, fit: 'fill' })
    .avif(FORMAT)
    .toBuffer()
}

async function copy(path: string) {
  const [host, name] = [basename(dirname(path)), basename(path, '.avif')]
  const source = await readFile(at(path))
  if (name === 'rig.json') {
    // A still portrait needs only these three numbers to fit the same camera shot.
    const {
      eyes: [
        {
          at: [left, y1],
        },
        {
          at: [right, y2],
        },
      ],
    } = JSON.parse(source.toString()) as Rig
    const eyes = { x: (left + right) / 2, y: (y1 + y2) / 2, apart: right - left }
    return write(`src/cast/pictures/${host}/eyes.json`, JSON.stringify(eyes))
  }
  const hash = createHash('sha256').update(source).digest('hex')
  const blur = blurs[name.split('-')[0]!]
  for (const [file, share] of Object.entries(copies[name] ?? { [name]: 1 })) {
    const from = [hash, share, blur ?? 0, FORMAT, versionOf('sharp')]
    const small = await store.get(from, () => shrink(source, share, blur))
    await write(`src/cast/pictures/${host}/${file}.avif`, small)
  }
}

export const pictures = () =>
  making('pictures', inputs, async () => {
    const left = inputs()
    // Each needs a lot of memory for a moment.
    const some = Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
      for (let path = left.pop(); path; path = left.pop()) await copy(path)
    })
    await Promise.all(some)
    await store.tidy()
  })
