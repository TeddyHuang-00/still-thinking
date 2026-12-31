/** Asks the player for the file that gets a copy of the save. */
import { engine } from '../engine/client.svelte'
import { remembered } from './memory'

const NAME = 'still-thinking.txt'
const types = [{ description: 'Still Thinking', accept: { 'text/plain': ['.txt'] } }]

/** Whether this browser lets a page go on writing to a file. */
export const canLink = 'showSaveFilePicker' in globalThis && 'showOpenFilePicker' in globalThis

const downloads = remembered('downloads')
/** When the last copy was downloaded, in milliseconds since 1970. */
export const downloaded = () => Number(downloads.all().at(-1)) || undefined

/** Players who close the question have answered it. */
async function unlessClosed(asking: Promise<void>) {
  try {
    await asking
  } catch (error) {
    if ((error as Error).name !== 'AbortError') throw error
  }
}

/** Begins a new file. An old one of the same name is emptied by the browser. */
export const create = () =>
  unlessClosed(
    window.showSaveFilePicker!({ types, suggestedName: NAME }).then((handle) =>
      engine.link(handle),
    ),
  )

/** Goes on with a file that may hold a game already. */
export const choose = () =>
  unlessClosed(
    window.showOpenFilePicker!({ types }).then(async ([handle]) => {
      if (handle) await allow(handle)
    }),
  )

/** Only works right after the player has touched something. */
export async function allow(handle: FileSystemFileHandle) {
  const answer = await handle.requestPermission?.({ mode: 'readwrite' })
  if ((answer ?? 'granted') === 'granted') engine.link(handle)
}

/** For browsers that only know downloads. */
export async function download() {
  engine.achieve('backup')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([await engine.exportSave()], { type: 'text/plain' }))
  link.download = NAME
  link.click()
  downloads.set([String(Date.now())])
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
