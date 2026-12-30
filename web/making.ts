/** What fonts and pictures have in common: the build makes them, and keeps them for the next one. */
import { createHash, randomUUID } from 'node:crypto'
import { globSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, relative } from 'node:path'
import type { Plugin } from 'vite'

export const web = new URL('.', import.meta.url)
export const at = (path: string) => new URL(path, web)
export const read = (path: string) => readFileSync(at(path), 'utf8')

export const versionOf = (name: string) =>
  (JSON.parse(read(`node_modules/${name}/package.json`)) as { version: string }).version

/** Others may read the same file, or make it at the same time. */
export async function write(path: string, content: Buffer | string) {
  const old = await readFile(at(path)).catch(() => undefined)
  if (old?.equals(Buffer.from(content))) return
  await mkdir(at(dirname(path)), { recursive: true })
  const draft = at(`${path}.${randomUUID()}`)
  await writeFile(draft, content)
  await rename(draft, at(path))
}

/** Files that take a while to make. Each has a hash of its own, so a change only costs a few. */
export class Store {
  readonly #folder: string
  readonly #ending: string
  readonly #used = new Set<string>()

  constructor(name: string, ending: string) {
    this.#folder = `node_modules/.cache/${name}/`
    this.#ending = ending
  }

  /** The file that comes from all of this. It is only made if there is none from before. */
  async get(from: unknown[], make: () => Promise<Buffer>): Promise<Buffer> {
    const hash = createHash('sha256').update(JSON.stringify(from)).digest('hex').slice(0, 32)
    const path = `${this.#folder}${hash}.${this.#ending}`
    this.#used.add(path)
    const kept = await readFile(at(path)).catch(() => undefined)
    if (kept) return kept
    const made = await make()
    await write(path, made)
    return made
  }

  /** Throws away what nobody has asked for since the last time. */
  async tidy() {
    const old = globSync(`${this.#folder}*.${this.#ending}`, { cwd: web })
    await Promise.all(
      old.filter((path) => !this.#used.has(path)).map((path) => rm(at(path), { force: true })),
    )
    this.#used.clear()
  }
}

/** Makes files before a build, and again whenever one of those changes that they come from. */
export const making = (
  name: string,
  inputs: () => string[],
  make: () => Promise<void>,
): Plugin => ({
  name,
  async config(_, { isPreview }) {
    if (!isPreview) await make()
  },
  configureServer({ watcher, config }) {
    let last = Promise.resolve()
    watcher.on('change', (path) => {
      if (!inputs().includes(relative(web.pathname, path))) return
      last = last.then(make).catch((error: Error) => config.logger.error(error.message))
    })
  },
})
