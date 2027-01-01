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
  active?.postMessage({ page: location.origin + location.pathname, files: [] })
  // These were asked for before anybody could keep them, and may still be on their way.
  new PerformanceObserver((list) => {
    // Resources already handled by this worker are being written by their fetch event.
    const files = list
      .getEntries()
      .filter((entry) => !(entry as PerformanceResourceTiming).workerStart)
      .map(({ name }) => name)
    if (files.length) active?.postMessage({ files })
  }).observe({ type: 'resource', buffered: true })
}
