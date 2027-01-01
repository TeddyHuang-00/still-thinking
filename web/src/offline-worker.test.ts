import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const origin = 'https://example.test'
const asset = '/assets/board-12345678.js'
const fetchFromHost = vi.fn<typeof fetch>()
const put = vi.fn(async (_key: string, _response: Response) => {})
const match = vi.fn(async (_key: string): Promise<Response | undefined> => undefined)
const open = vi.fn(async () => ({ match, put }))

type Event = {
  request: Request
  respondWith: (result: Promise<Response>) => void
  waitUntil: (work: Promise<unknown>) => void
}
let serve: (event: Event) => void

function request(path = '/') {
  const request = new Request(origin + path)
  if (path !== asset) Object.defineProperty(request, 'mode', { value: 'navigate' })
  let answer: Promise<Response> | undefined
  const waiting: Promise<unknown>[] = []
  serve({
    request,
    respondWith: (response) => (answer = response),
    waitUntil: (work) => waiting.push(work),
  })
  return { answer: answer!, waiting }
}

function response(status = 200) {
  const file = new Response('game', { status })
  Object.defineProperty(file, 'type', { value: 'basic' })
  return file
}

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('location', { origin })
  vi.stubGlobal('self', {
    addEventListener(type: string, handler: typeof serve) {
      if (type === 'fetch') serve = handler
    },
  })
  vi.stubGlobal('caches', { open })
  vi.stubGlobal('fetch', fetchFromHost)
  await import('./offline-worker')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

test('a slow page can update the cache after the player gets the last good copy', async () => {
  vi.useFakeTimers()
  const previous = response()
  match.mockResolvedValue(previous)
  let finish!: (result: Response) => void
  fetchFromHost.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const { answer, waiting } = request('/fr/')
  await vi.advanceTimersByTimeAsync(5000)
  await expect(answer).resolves.toBe(previous)
  expect(put).not.toHaveBeenCalled()
  finish(response())
  await Promise.all(waiting)
  expect(put).toHaveBeenCalledWith('/fr/', expect.any(Response))
})

test('an asset already stored by name needs no network request', async () => {
  const known = response()
  match.mockResolvedValue(known)
  await expect(request(asset).answer).resolves.toBe(known)
  expect(fetchFromHost).not.toHaveBeenCalled()
})

for (const path of ['/', asset]) {
  test(`a denied cache does not block ${path}`, async () => {
    open.mockRejectedValue(new Error('blocked'))
    const fresh = response()
    fetchFromHost.mockResolvedValue(fresh)
    const { answer, waiting } = request(path)
    await expect(answer).resolves.toBe(fresh)
    await Promise.all(waiting)
    expect(fetchFromHost).toHaveBeenCalledTimes(1)
  })

  test(`cache writes for ${path} survive the end of the response`, async () => {
    fetchFromHost.mockResolvedValue(response())
    const { answer, waiting } = request(path)
    expect(await (await answer).text()).toBe('game')
    expect(waiting.length).toBeGreaterThan(0)
    await Promise.all(waiting)
    expect(put).toHaveBeenCalledOnce()
    expect(await put.mock.calls[0]![1].text()).toBe('game')
  })
}

test('a temporary server error uses the last good page but a missing page stays missing', async () => {
  const known = response()
  match.mockResolvedValue(known)
  const missing = response(404)
  fetchFromHost.mockResolvedValueOnce(response(503)).mockResolvedValueOnce(missing)
  await expect(request('/de/').answer).resolves.toBe(known)
  await expect(request('/de/').answer).resolves.toBe(missing)
  expect(put).not.toHaveBeenCalled()
})

test('the game can open from the network when the stored copy is unreadable', async () => {
  match.mockRejectedValue(new Error('cannot read'))
  const fresh = response()
  fetchFromHost.mockResolvedValue(fresh)
  await expect(request().answer).resolves.toBe(fresh)
})
