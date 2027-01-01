/**
 * Keeps the files of the game, so that each is fetched only once and the game also opens
 * without a connection. What it doesn't know about goes to the network as ever.
 */
/** What is different here from a page. The types for both don't go together. */
interface Lasting extends Event {
  waitUntil: (work: Promise<unknown>) => void
}
interface Fetching extends Lasting {
  request: Request
  respondWith: (answer: Promise<Response>) => void
}
interface Telling extends Lasting {
  data: { page?: string; files: string[] }
}
declare const self: {
  skipWaiting: () => Promise<void>
  clients: { claim: () => Promise<void> }
  addEventListener: {
    (type: 'install' | 'activate', listen: (event: Lasting) => void): void
    (type: 'fetch', listen: (event: Fetching) => void): void
    (type: 'message', listen: (event: Telling) => void): void
  }
}

const FILES = 'still-thinking:files'
const PAGES = 'still-thinking:pages'
/** Files have another name whenever they change, so old ones are only in the way. */
const DAYS = 60
/** How long a page may take before the last copy of it has to do. */
const PATIENCE_MS = 5000

/** Whether the name of a file tells what is in it. */
const isFixed = ({ origin, pathname }: URL) =>
  origin === location.origin && /\/assets\/[^/]+-[\w-]{8}\.\w+$/.test(pathname)

/** Only what arrived in one piece. */
const isWhole = (response: Response) => response.status === 200 && response.type === 'basic'

/** A browser can deny cache storage even when the network is working. */
async function open(name: string) {
  try {
    return await caches.open(name)
  } catch {
    return undefined
  }
}

async function file(request: Request, event: Lasting): Promise<Response> {
  const cache = await open(FILES)
  const known = await cache?.match(request.url).catch(() => undefined)
  if (known) return known
  const response = await fetch(request)
  if (cache && isWhole(response)) {
    event.waitUntil(cache.put(request.url, response.clone()).catch(() => {}))
  }
  return response
}

/** Prefer a fresh page, but fall back on a timeout, a broken connection or a server error. */
function page(request: Request, event: Lasting): Promise<Response> {
  const key = new URL(request.url).pathname
  const pages = open(PAGES)
  const known = pages.then((cache) => cache?.match(key)).catch(() => undefined)
  const arriving = fetch(request)
  // Retain a late response for the next visit, even after serving the cached page.
  event.waitUntil(
    arriving
      .then(async (response) => {
        if (!isWhole(response)) return
        const copy = response.clone()
        await (await pages)?.put(key, copy)
      })
      .catch(() => {}),
  )

  const current = arriving.then(
    async (response) => (response.status >= 500 ? ((await known) ?? response) : response),
    async (error) => {
      const saved = await known
      if (saved) return saved
      throw error
    },
  )
  let timer: ReturnType<typeof setTimeout>
  const fallback = new Promise<Response>((resolve) => {
    timer = setTimeout(() => resolve(known.then((saved) => saved ?? current)), PATIENCE_MS)
  })
  return Promise.race([current, fallback]).finally(() => clearTimeout(timer))
}

async function tidy() {
  const files = await open(FILES)
  if (!files) return
  for (const request of await files.keys()) {
    const response = await files.match(request)
    const age = Date.now() - Date.parse(response?.headers.get('date') ?? '')
    if (age > DAYS * 86_400_000) await files.delete(request)
  }
}

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) =>
  event.waitUntil(
    self.clients
      .claim()
      .then(tidy)
      .catch(() => {}),
  ),
)

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  if (request.mode === 'navigate') event.respondWith(page(request, event))
  else if (isFixed(new URL(request.url))) event.respondWith(file(request, event))
})

/** A page that was there first tells what it has fetched already. */
self.addEventListener('message', (event) => {
  const { page: address, files } = event.data
  event.waitUntil(
    Promise.all([
      address &&
        new URL(address).origin === location.origin &&
        page(new Request(address), event).catch(() => {}),
      ...files
        .filter((address) => isFixed(new URL(address)))
        .map((address) => file(new Request(address), event).catch(() => {})),
    ]),
  )
})

export {}
