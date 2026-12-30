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
import { at, making, Store, versionOf, web, write } from './making.ts'

/** Lines keep their colours, unlike in WebP. More effort takes much longer and saves little. */
const FORMAT = { quality: 70, effort: 3, chromaSubsampling: '4:4:4' } as const

/** What is made of a picture, by its name: files, and how large they are in comparison. */
const copies: Record<string, Record<string, number>> = {
  // Most screens show nobody so large that they need all of it.
  atlas: { atlas: 0.5, 'atlas-fine': 1 },
  props: { props: 0.5 },
}

const inputs = () => globSync('src/cast/art/*/*.avif', { cwd: web }).sort()
const store = new Store('pictures', 'avif')

async function shrink(source: Buffer, share: number): Promise<Buffer> {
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
  const hash = createHash('sha256').update(source).digest('hex')
  for (const [file, share] of Object.entries(copies[name] ?? { [name]: 1 })) {
    const from = [hash, share, FORMAT, versionOf('sharp')]
    const small = await store.get(from, () => shrink(source, share))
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
