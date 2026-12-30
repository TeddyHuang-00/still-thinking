/**
 * Fetches files before anything needs them, and tells how much of them has arrived, as a
 * share. Browsers keep them, so that using them takes no more time.
 */
export async function ahead(files: string[], tell: (share: number) => void = () => {}) {
  const responses = await Promise.all(
    // Small files are part of others.
    files.filter((file) => !file.startsWith('data:')).map((file) => fetch(file)),
  )
  if (responses.some(({ ok }) => !ok)) throw new Error('A file of the theme is missing')
  const size = ({ headers }: Response) => Number(headers.get('content-length') ?? 0)
  const whole = responses.reduce((sum, response) => sum + size(response), 0)
  let arrived = 0
  await Promise.all(
    responses.map(async ({ body }) => {
      const reader = body!.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) return
        arrived += value.length
        if (whole > 0) tell(Math.min(1, arrived / whole))
      }
    }),
  )
}
