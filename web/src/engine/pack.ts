/** Turns saves into text that is short enough to send along with a link, and back. */
import { Unreachable } from '../releases/steps'
import type { SaveProblem } from './protocol'

async function through(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> {
  const squeezed = new Blob([bytes]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(squeezed).arrayBuffer())
}

/** A missing update says nothing about the contents of the save. */
export function problemOf(error: unknown): SaveProblem {
  if (error instanceof Unreachable) return 'unavailable'
  if (error instanceof Error) {
    const { message } = error
    if (message === 'notASave' || message === 'tooOld' || message === 'tooNew') return message
  }
  return 'damaged'
}

const refuse = (problem: SaveProblem) => new Error(problem)

/** Uses only letters that links and chats leave alone. */
export async function pack(save: string): Promise<string> {
  const bytes = await through(new TextEncoder().encode(save), new CompressionStream('deflate'))
  const letters = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  return btoa(letters).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

/** What every compressed text begins with, however hard it was squeezed. */
const START = /^e[A-P]/

/** Throws a {@link SaveProblem}. */
export async function unpack(text: string): Promise<string> {
  const code = text.replace(/\s/g, '')
  if (!START.test(code)) throw refuse('notASave')
  try {
    const letters = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0))
    return new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate')))
  } catch {
    throw refuse('damaged')
  }
}
