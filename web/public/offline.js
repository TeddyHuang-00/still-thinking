/**
 * Keeps the files of the game, so that each is fetched only once and the game also opens
 * without a connection. What it doesn't know about goes to the network as ever.
 */
const FILES = 'still-thinking:files'
const PAGES = 'still-thinking:pages'
/** Files have another name whenever they change, so old ones are only in the way. */
const DAYS = 60
/** How long a page may take before the last copy of it has to do. */
const PATIENCE_MS = 5000

/** Whether the name of a file tells what is in it. */
const isFixed = ({ origin, pathname }) =>
  origin === location.origin && /\/assets\/[^/]+-[\w-]{8}\.\w+$/.test(pathname)

/** Only what arrived in one piece. */
const isWhole = (response) => response.status === 200 && response.type === 'basic'

async function file(request) {
  const files = await caches.open(FILES)
  const known = await files.match(request.url)
  if (known) return known
  const response = await fetch(request)
  // There may be no room, which is no reason to do without the file.
  if (isWhole(response)) files.put(request.url, response.clone()).catch(() => {})
  return response
}

/** A page is always the newest one, if there is a connection. */
async function page(request) {
  const pages = await caches.open(PAGES)
  const key = new URL(request.url).pathname
  const arriving = fetch(request).then((response) => {
    if (isWhole(response)) pages.put(key, response.clone()).catch(() => {})
    return response
  })
  const known = await pages.match(key)
  if (!known) return arriving
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE_MS, known))
  return Promise.race([arriving.catch(() => known), late])
}

async function tidy() {
  const files = await caches.open(FILES)
  for (const request of await files.keys()) {
    const response = await files.match(request)
    const age = Date.now() - Date.parse(response?.headers.get('date') ?? '')
    if (age > DAYS * 86_400_000) await files.delete(request)
  }
}

addEventListener('install', () => skipWaiting())
addEventListener('activate', (event) => event.waitUntil(clients.claim().then(tidy)))

addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  if (request.mode === 'navigate') event.respondWith(page(request))
  else if (isFixed(new URL(request.url))) event.respondWith(file(request))
})

/** A page that was there first tells what it has fetched already. */
addEventListener('message', (event) => {
  const { page: address, files } = event.data
  event.waitUntil(
    Promise.all([
      page(new Request(address)).catch(() => {}),
      ...files
        .filter((address) => isFixed(new URL(address)))
        .map((address) => file(new Request(address)).catch(() => {})),
    ]),
  )
})
