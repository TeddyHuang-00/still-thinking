// Adds the files of earlier releases to a new build. The page may come out of a cache,
// or may have been open since before a release, and it still asks for its own files then.
// Run after building and before publishing.
import { readdir, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { folder, languages, SITE } from './pages/words.ts'

const DAYS = 30
/** Which files are only kept, and the day on which they were replaced. */
const LIST = 'assets/kept.json'

const dist = new URL('../dist/', import.meta.url)
const today = new Date().toISOString().slice(0, 10)
const age = (day: string) => (Date.parse(today) - Date.parse(day)) / 86_400_000

/** The names of built files in some text. */
const named = (text: string): string[] =>
  text.match(/(?<=["'`/(])[\w.-]+-[\w-]{8}\.(?:js|css|wasm|woff2|webp)\b/g) ?? []

/**
 * When this run began, in seconds. The release before was online by then, but caches may
 * still have the one before that.
 */
const START = Number(process.env.START ?? 0)

async function get(path: string): Promise<Buffer | undefined> {
  const response = await fetch(`${SITE}${path}`)
  // Caches remember for hours that something is missing.
  if (response.status === 404) return
  const cached = Date.now() / 1000 - Number(response.headers.get('age') ?? 0)
  // Built files have another name whenever they change.
  if (cached < START && named(`/${path}`).length === 0) {
    console.log(`waiting for a newer copy of /${path}`)
    await response.body?.cancel()
    await sleep(30_000)
    return get(path)
  }
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

/** Every file of the release that is online, found by following their names. */
async function online() {
  const files = new Map<string, Buffer>()
  const pages = await Promise.all(languages.map((language) => get(folder(language))))
  let names = new Set(pages.flatMap((page) => named(String(page ?? ''))))
  while (names.size > 0) {
    const fresh = [...names].filter((name) => !files.has(name))
    const contents = await Promise.all(fresh.map((name) => get(`assets/${name}`)))
    names = new Set()
    for (const [at, name] of fresh.entries()) {
      const content = contents[at]
      if (!content) throw new Error(`${name} is not online`)
      files.set(name, content)
      if (/\.(js|css)$/.test(name)) for (const other of named(String(content))) names.add(other)
    }
  }
  return files
}

const built = new Set(await readdir(new URL('assets/', dist)))
const unknown = [...built].filter((name) => named(`/${name}`).length === 0)
if (unknown.length > 0) throw new Error(`Older pages would lose ${unknown.join(', ')}`)
const kept: Record<string, string> = {}
const keep = async (name: string, content: Buffer | undefined, day: string) => {
  if (!content || built.has(name) || name in kept) return
  await writeFile(new URL(`assets/${name}`, dist), content)
  kept[name] = day
}

const before: Record<string, string> = JSON.parse(String((await get(LIST)) ?? '{}'))
for (const [name, content] of await online()) await keep(name, content, today)
for (const [name, day] of Object.entries(before)) {
  if (age(day) < DAYS) await keep(name, await get(`assets/${name}`), day)
}
await writeFile(new URL(LIST, dist), JSON.stringify(kept))
console.log(`${built.size} files built, ${Object.keys(kept).length} kept from earlier releases`)
