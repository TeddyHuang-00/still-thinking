import engine from './engine/pkg/engine_bg.wasm?url'

/** Has the browser keep the files of the game. See `offline-worker.ts`. */
export async function keepFiles() {
  if (!('serviceWorker' in navigator)) return
  // Next to the page in English, whichever one this is.
  const script = new URL('../offline.js', new URL(import.meta.url))
  const container = navigator.serviceWorker
  const isFirst = !container.controller
  await container.register(script, { updateViaCache: 'none' })
  if (!isFirst) return
  const { active } = await container.ready
  const fetched = performance.getEntriesByType('resource').map(({ name }) => name)
  // The engine is fetched by a worker, of which this page doesn't know.
  const files = [...fetched, new URL(engine, location.href).href]
  active?.postMessage({ page: location.origin + location.pathname, files })
}
