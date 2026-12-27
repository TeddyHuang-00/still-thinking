import type { Save } from './older'

/** Turns an older save into one that the engine can read. Leaves everything else alone. */
export async function upToDate(text: string, version: number): Promise<string> {
  let save: Partial<Save> | null
  try {
    save = JSON.parse(text)
  } catch {
    return text
  }
  if (!save || typeof save.version !== 'number' || save.version >= version) return text
  const { upgrade } = await import('./older')
  return JSON.stringify(upgrade(save as Save, version))
}
