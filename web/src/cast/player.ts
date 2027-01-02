import { atlasOf, stillOf, usePortrait } from './art'
import { expressions } from './faces'
import { gestures } from './gestures'
import type { HostId } from './hosts'
import init, { Puppet, type Acting, type Rig, type Sheets } from './pkg/puppet'
import wasm from './pkg/puppet_bg.wasm?url'
import { canDraw } from './stage'

const rigs = import.meta.glob<Rig>('./art/*/rig.json', { import: 'default' })
const sheets = import.meta.glob<Sheets>('./art/*/sheets.json', { import: 'default' })
const actings = import.meta.glob<Acting>('./acting/*.ts', { import: 'default' })

/** The program that moves everybody. It is only fetched once somebody is there. */
export const filesFor = (id: HostId) =>
  usePortrait() || !canDraw() ? [stillOf(id)] : [wasm, atlasOf(id)]

let memory: Promise<WebAssembly.Memory> | undefined
const start = async () => (await init({ module_or_path: wasm })).memory

/** Puts a host together, who can act from then on. */
export async function wake(id: HostId): Promise<{ puppet: Puppet; memory: WebAssembly.Memory }> {
  memory ??= start().catch((error: unknown) => {
    memory = undefined
    throw error
  })
  const [of, rig, tiles, acting] = await Promise.all([
    memory,
    rigs[`./art/${id}/rig.json`]!(),
    sheets[`./art/${id}/sheets.json`]!(),
    actings[`./acting/${id}.ts`]!(),
  ])
  const seed = Math.floor(Math.random() * 2 ** 32)
  const library = { faces: expressions, gestures }
  return { memory: of, puppet: new Puppet({ rig, sheets: tiles, acting }, library, seed) }
}

/** How many seconds it takes to say something. */
export const lasts = (words: string) => Puppet.lasts(words)
