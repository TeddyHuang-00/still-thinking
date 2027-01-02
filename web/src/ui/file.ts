/** Asks the player for the file that gets a copy of the save. */
import { engine } from '../engine/client.svelte'
import { remembered } from './memory'

const NAME = 'still-thinking.txt'
const types = [{ description: 'Still Thinking', accept: { 'text/plain': ['.txt'] } }]

/** Whether this browser lets a page go on writing to a file. */
export const canLink = () =>
  engine.saving &&
  typeof window.showSaveFilePicker === 'function' &&
  typeof window.showOpenFilePicker === 'function'

const downloads = remembered('downloads')
/** The browser knows whether the download finished. We only know when it was requested. */
export function downloaded() {
  const at = Number(downloads.all().at(-1))
  // A damaged preference must not take the save menu down with the date formatter.
  return at > 0 && at <= Date.now() ? at : undefined
}

/** Only an accepted choice should dismiss the backup offer. */
type Outcome = 'accepted' | 'cancelled' | 'failed'
async function attempt(work: () => Promise<void>): Promise<Outcome> {
  const game = engine.phase
  try {
    await work()
    return game === engine.phase ? 'accepted' : 'cancelled'
  } catch (error) {
    if (game !== engine.phase || (error as Error).name === 'AbortError') return 'cancelled'
    if (engine.file.is === 'none') engine.file = { is: 'none', problem: 'unusable' }
    return 'failed'
  }
}

export const create = () =>
  attempt(async () => {
    const game = engine.phase
    const file = await window.showSaveFilePicker!({ types, suggestedName: NAME })
    if (game === engine.phase) engine.link(file)
  })

export const choose = () =>
  attempt(async () => {
    const game = engine.phase
    const [file] = await window.showOpenFilePicker!({ types })
    if (file && game === engine.phase) await permit(file)
  })

async function permit(handle: FileSystemFileHandle) {
  const game = engine.phase
  const answer = await handle.requestPermission?.({ mode: 'readwrite' })
  if (answer && answer !== 'granted') throw new DOMException('Permission denied', 'NotAllowedError')
  if (game === engine.phase) engine.link(handle)
}

export const allow = (handle: FileSystemFileHandle) => attempt(() => permit(handle))

/** For browsers that only know downloads. */
export const download = () =>
  attempt(async () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([await engine.exportSave()], { type: 'text/plain' }))
    link.download = NAME
    try {
      link.click()
      engine.achieve('backup')
      downloads.set([String(Date.now())])
    } finally {
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
  })
