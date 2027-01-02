import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { beforeAll, describe, expect, test } from 'vitest'
import { atlasOf, eyesOf } from './art'
import { expressions, faces } from './faces'
import { gestures } from './gestures'
import { hostIds, type HostId } from './hosts'
import {
  initSync,
  Puppet,
  type Acting,
  type Cue,
  type Prop,
  type Rig,
  type Sheets,
} from './pkg/puppet'
import { thingsIn } from './rooms'
import { framing, WHOLE } from './shots'

const rigs = import.meta.glob<Rig>('./art/*/rig.json', { eager: true, import: 'default' })
const sheets = import.meta.glob<Sheets>('./art/*/sheets.json', { eager: true, import: 'default' })
const actings = import.meta.glob<Acting>('./acting/*.ts', { eager: true, import: 'default' })

let memory: WebAssembly.Memory
beforeAll(() => {
  const module = readFileSync(new URL('./pkg/puppet_bg.wasm', import.meta.url))
  memory = initSync({ module }).memory
})

const actingOf = (id: HostId) => actings[`./acting/${id}.ts`]!
const rigOf = (id: HostId) => rigs[`./art/${id}/rig.json`]!

function wake(id: HostId): Puppet {
  const host = { rig: rigOf(id), sheets: sheets[`./art/${id}/sheets.json`]!, acting: actingOf(id) }
  const puppet = new Puppet(host, { faces: expressions, gestures }, 1)
  puppet.camera(-200, -200, 1200, 1200)
  for (const [name, [x, y]] of Object.entries(thingsIn(id, 'room', 1))) {
    puppet.place(name, 1000 * x, 1000 * y)
  }
  return puppet
}

/** Everything has to stay where a picture could be. */
function look(puppet: Puppet, when: string) {
  const all = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.verticesInUse)
  const wrong = all.findIndex((value, index) =>
    index % 3 === 2 ? !(value >= 0 && value <= 1.001) : !(Math.abs(value) < 20_000),
  )
  if (wrong >= 0) throw new Error(`${all[wrong]} at ${wrong}, ${when}`)
}

/** Lets time pass. Returns whether any props have come. */
function watch(puppet: Puppet, seconds: number, step = 1 / 30): { props: boolean } {
  let props = false
  for (let time = 0; time < seconds; time += step) {
    puppet.step(step)
    look(puppet, `after ${time.toFixed(2)} s`)
    props ||= puppet.verticesInUse > puppet.firstProp
  }
  return { props }
}

const propsOf = ({ props = [], idles, win }: Acting): Prop[] => [
  ...props,
  ...[...idles, win].flatMap((take) => take.props ?? []),
]

describe.each(hostIds)('%s', (id) => {
  test('the portrait and the puppet share the same camera framing', () => {
    const puppet = wake(id)
    const { x, y, apart } = eyesOf(id)
    const eyes = puppet.eyes
    puppet.free()
    for (const [i, coordinate] of [x, y, apart].entries()) expect(eyes[i]).toBeCloseTo(coordinate)
  })

  test('makes every face, and has a gesture for each occasion', () => {
    const puppet = wake(id)
    const cues = Object.keys(actingOf(id).cues) as Cue[]
    for (const face of faces) {
      for (const cue of [undefined, ...cues]) {
        puppet.pose(face, cue)
        look(puppet, `${face}, ${cue}`)
      }
    }
    for (const cue of cues) {
      puppet.speak('smile', cue, 'And this is how it looks.')
      watch(puppet, 2.5, 1 / 15)
    }
    puppet.free()
  })

  test('has two arms, whatever one of them does', () => {
    const { size, tiles } = sheets[`./art/${id}/sheets.json`]!.host
    const [left, top, width, height] = tiles.forearm!
    const puppet = wake(id)
    // Arms hang down a long way.
    puppet.camera(-200, -200, 1200, 2400)
    const [middle] = puppet.eyes
    for (const cue of [undefined, ...(Object.keys(actingOf(id).cues) as Cue[])]) {
      puppet.pose('smile', cue)
      const texture = new Float32Array(memory.buffer, puppet.texture, 2 * puppet.firstProp)
      const vertices = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.firstProp)
      const sides = new Set<string>()
      for (let at = 0; at < puppet.firstProp; at++) {
        const [u, v] = [texture[2 * at]! * size[0]!, texture[2 * at + 1]! * size[1]!]
        const isArm = u >= left! && u <= left! + width! && v >= top! && v <= top! + height!
        if (isArm && vertices[3 * at + 2]! > 0.99) {
          sides.add(vertices[3 * at]! < middle! ? 'left' : 'right')
        }
      }
      expect([...sides].sort(), cue).toEqual(['left', 'right'])
    }
    puppet.free()
  })

  test('turns a sleeve over together with the hand', () => {
    const { size, tiles } = sheets[`./art/${id}/sheets.json`]!.host
    const { hands } = rigOf(id).arms
    const puppet = wake(id)
    puppet.camera(-200, -200, 1200, 2400)
    const indices = new Uint16Array(memory.buffer, puppet.indices, puppet.indexCount).slice()
    /** How much room a piece takes on the screen, apart from parts before some vertex */
    const seen = (piece: string, first = 0) => {
      const [left, top, width, height] = tiles[piece]!
      const texture = new Float32Array(memory.buffer, puppet.texture, 2 * puppet.firstProp)
      const vertices = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.firstProp)
      let area = 0
      for (let at = 0; at < indices.length; at += 3) {
        const corners = [...indices.subarray(at, at + 3)]
        if (corners.some((corner) => corner < first || corner >= puppet.firstProp)) continue
        const inside = corners.every((corner) => {
          const u = texture[2 * corner]! * size[0]! - left!
          const v = texture[2 * corner + 1]! * size[1]! - top!
          return u > -0.5 && u < width! + 0.5 && v > -0.5 && v < height! + 0.5
        })
        if (!inside) continue
        const [from, next, last] = corners.map((corner) => vertices.subarray(3 * corner))
        const [a, b] = [next, last].map((to) => [to![0]! - from![0]!, to![1]! - from![1]!])
        const alpha = Math.min(from![2]!, next![2]!, last![2]!)
        area += (alpha * Math.abs(a![0]! * b![1]! - a![1]! * b![0]!)) / 2
      }
      return area
    }
    expect(tiles.innerSleeve!.slice(2)).toEqual(tiles.forearm!.slice(2))
    for (const cue of [undefined, ...(Object.keys(actingOf(id).cues) as Cue[])]) {
      puppet.pose('smile', cue)
      const shown = (Object.keys(hands) as (keyof typeof hands)[]).filter((name) => seen(name) > 1)
      const turns = puppet.firstMoving < puppet.firstProp
      const inner = turns
        ? seen('innerSleeve', puppet.firstMoving) > seen('forearm', puppet.firstMoving)
        : seen('innerSleeve') > 1
      const inside = shown.some((name) => hands[name].inside)
      expect(inner, `${cue}: ${shown}`).toBe(Boolean(inside))
    }
    puppet.free()
  })

  test.each([0.3, 0.38, 0.56])('fills a picture that is %d times as wide as high', (aspect) => {
    const { size, tiles } = sheets[`./art/${id}/sheets.json`]!.host
    const [x0, y0, width, height] = tiles.bodice!
    const puppet = wake(id)
    const [x, y, apart] = puppet.eyes as unknown as [number, number, number]
    const view = framing({ x, y, apart }, WHOLE, 1000 * aspect, 1000, puppet.foot)
    const [left, top] = [-view.x / view.scale, -view.y / view.scale]
    const bottom = top + 1000 / view.scale
    puppet.camera(left, top, left + (1000 * aspect) / view.scale, bottom)
    const texture = new Float32Array(memory.buffer, puppet.texture, 2 * puppet.firstProp)
    const corners = [...Array(puppet.firstProp).keys()].filter((at) => {
      const [u, v] = [texture[2 * at]! * size[0]!, texture[2 * at + 1]! * size[1]!]
      return Math.abs(v - y0! - height!) < 0.5 && u > x0! - 0.5 && u < x0! + width! + 0.5
    })
    expect(corners).toHaveLength(2)
    /** Where the lower edge of the clothes is the highest */
    const edge = () => {
      const all = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.firstProp)
      return Math.min(...corners.map((at) => all[3 * at + 1]!))
    }
    const { cues, idles } = actingOf(id)
    const goOn = (seconds: number, when: string) => {
      for (let time = 0; time < seconds; time += 1 / 15) {
        puppet.step(1 / 15)
        expect(edge(), when).toBeGreaterThanOrEqual(bottom)
      }
    }
    for (const cue of Object.keys(cues) as Cue[]) {
      puppet.speak('laugh', cue, 'And this is how it looks.')
      goOn(2.5, cue)
    }
    for (const [index, { lasts }] of idles.entries()) {
      puppet.idle(index)
      goOn(lasts, `idle ${index}`)
    }
    puppet.free()
  })

  test('holds everything where it is fastened', () => {
    const { size, tiles } = sheets[`./art/${id}/sheets.json`]!.host
    const puppet = wake(id)
    puppet.pose('smile')
    const texture = new Float32Array(memory.buffer, puppet.texture, 2 * puppet.firstProp)
    const vertices = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.firstProp)
    for (const { id: name, at, tip, holds } of rigOf(id).pieces) {
      if (!holds) continue
      const [left, top, width, height] = tiles[name]!
      /** Where a corner of the drawing is now */
      const corner = (right: number, down: number) => {
        const found = [...Array(puppet.firstProp).keys()].find(
          (point) =>
            Math.abs(texture[2 * point]! * size[0]! - left! - right * width!) < 0.5 &&
            Math.abs(texture[2 * point + 1]! * size[1]! - top! - down * height!) < 0.5,
        )
        return [...vertices.slice(3 * found!, 3 * found! + 2)]
      }
      const [from, aside, below] = [corner(0, 0), corner(1, 0), corner(0, 1)]
      const place = [0, 1].map((axis) => {
        const across = ((tip[0] - at[0]) / width!) * (aside[axis]! - from[axis]!)
        return from[axis]! + across + ((tip[1] - at[1]) / height!) * (below[axis]! - from[axis]!)
      })
      expect(Math.hypot(place[0]! - holds[0], place[1]! - holds[1]), name).toBeLessThan(20)
    }
    puppet.free()
  })

  test('shows no triangle of which only some corners can be seen', () => {
    const { idles, cues } = actingOf(id)
    const puppet = wake(id)
    const corners = new Uint16Array(memory.buffer, puppet.indices, puppet.indexCount).slice()
    const torn = () => {
      const all = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.vertexCount)
      const seen = (at: number) => all[3 * corners[at]! + 2]! > 0
      let count = 0
      for (let at = 0; at < corners.length; at += 3)
        if (seen(at) !== seen(at + 1) || seen(at) !== seen(at + 2)) count++
      return count
    }
    for (const cue of Object.keys(cues) as Cue[]) {
      puppet.speak('smile', cue, 'Arms go up, and down again.')
      for (let time = 0; time < 2.6; time += 1 / 20) {
        puppet.step(1 / 20)
        expect(torn(), cue).toBe(0)
      }
    }
    for (const [index, { lasts }] of idles.entries()) {
      puppet.idle(index)
      for (let time = 0; time < lasts; time += 1 / 10) {
        puppet.step(1 / 10)
        expect(torn(), `idle ${index}`).toBe(0)
      }
    }
    puppet.free()
  })

  test('takes the same pose every time, whatever happened before', () => {
    const puppet = wake(id)
    const all = () => new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.firstProp).slice()
    puppet.pose('wow', 'think')
    const before = all()
    puppet.speak('laugh', 'win', 'And something else in between.')
    watch(puppet, 1.3)
    puppet.pose('sad')
    expect(all()).not.toEqual(before)
    puppet.pose('wow', 'think')
    expect(all()).toEqual(before)
    puppet.free()
  })

  test('plays every scene to its end', () => {
    const { idles, win, props } = actingOf(id)
    const puppet = wake(id)
    for (const [index, idle] of idles.entries()) {
      watch(puppet, 3, 1 / 15)
      puppet.idle(index)
      expect(watch(puppet, idle.lasts).props, `idle ${index}`).toBe(!!(props ?? idle.props))
    }
    watch(puppet, 3, 1 / 15)
    puppet.speak('laugh', 'win', 'Done.')
    expect(watch(puppet, win.lasts).props).toBe(true)
    puppet.free()
  })

  test('knows everything that props are fastened to', () => {
    const pieces = rigOf(id).pieces.map((piece) => piece.id)
    const places = ['middle', 'left', 'top', 'right']
    const known = [...pieces, ...Object.keys(thingsIn(id, 'room', 1)), ...places]
    for (const { tile, path } of propsOf(actingOf(id))) {
      for (const [, , from] of Object.values(path)) {
        if (from) expect(known, tile).toContain(from.replace(/\.tip$/, ''))
      }
    }
  })
})

test.each([
  ['claudia', 'back'],
  ['callie', 'hello'],
  ['bunny', 'win'],
] as const)('%s keeps the same gesture as the picture narrows', (id, cue) => {
  const wide = wake(id)
  const narrow = wake(id)
  const [x, y, apart] = wide.eyes as unknown as [number, number, number]
  // Compare the host in drawing units. Props can move with the frame.
  const host = (puppet: Puppet) =>
    Buffer.from(
      memory.buffer,
      puppet.vertices,
      3 * puppet.firstProp * Float32Array.BYTES_PER_ELEMENT,
    )
  try {
    for (const puppet of [wide, narrow]) {
      const half = (puppet === wide ? 5 : 2.63) * apart
      puppet.camera(x - half, y - 3 * apart, x + half, y + 7 * apart)
      puppet.speak('smile', cue, 'Good to see you.')
    }
    for (let frame = 1; frame <= 120; frame++) {
      wide.step(1 / 30)
      narrow.step(1 / 30)
      expect(host(narrow).equals(host(wide)), `frame ${frame}`).toBe(true)
    }
  } finally {
    wide.free()
    narrow.free()
  }
})

test.each([4, 138, 239])('bunny keeps one courier when interrupted at frame %i', (cut) => {
  const puppet = wake('bunny')
  const { size, tiles } = sheets['./art/bunny/sheets.json']!.props
  const [x, y] = thingsIn('bunny', 'room', 1).dock!
  const couriers = [tiles.courier!, tiles.docked!]
  puppet.speak('laugh', 'win', 'We won!')
  let travelled = false
  try {
    for (let frame = 1; frame <= cut + 30; frame++) {
      if (frame === cut) puppet.speak('smile', 'back', 'Hello again.')
      puppet.step(1 / 60)
      const uv = new Float32Array(memory.buffer, puppet.texture, 2 * puppet.verticesInUse)
      const points = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.verticesInUse)
      const centres: [number, number][] = []
      for (let i = puppet.firstProp; i < puppet.verticesInUse; i += 4) {
        // Identify either sprite by its centre in the atlas, ignoring the trail.
        const u = ((uv[2 * i]! + uv[2 * i + 6]!) * size[0]!) / 2
        const v = ((uv[2 * i + 1]! + uv[2 * i + 7]!) * size[1]!) / 2
        if (!couriers.some(([l, t, w, h]) => l < u && u < l + w && t < v && v < t + h)) continue
        const a = 3 * i
        expect(points[a + 2], `opacity at ${frame}`).toBe(1)
        centres.push([(points[a]! + points[a + 9]!) / 2, (points[a + 1]! + points[a + 10]!) / 2])
      }
      expect(centres, `couriers at ${frame}`).toHaveLength(1)
      const [cx, cy] = centres[0]!
      const distance = Math.hypot(cx - 1000 * x, cy - 1000 * y)
      travelled ||= distance > 1
      if (frame >= cut + 25) expect(distance).toBeLessThan(0.01)
    }
    expect(travelled).toBe(cut > 9)
  } finally {
    puppet.free()
  }
})

/** Follow a point on the open hand in distances between the eyes. */
function palm(puppet: Puppet, id: HostId, down: number) {
  const { size, tiles } = sheets[`./art/${id}/sheets.json`]!.host
  const [left, top, width, height] = tiles.palm!
  const u = left! + width! / 2
  const v = top! + down * height!
  const texture = new Float32Array(memory.buffer, puppet.texture, 2 * puppet.firstProp)
  const vertices = new Float32Array(memory.buffer, puppet.vertices, 3 * puppet.firstProp)
  for (let i = 0; i < puppet.firstProp; i++) {
    if (vertices[3 * i + 2]! <= 0.9) continue
    if (Math.abs(texture[2 * i]! * size[0]! - u) >= 0.5) continue
    if (Math.abs(texture[2 * i + 1]! * size[1]! - v) >= 0.5) continue
    const [x, y, apart] = puppet.eyes as unknown as [number, number, number]
    return {
      out: (actingOf(id).side * (vertices[3 * i]! - x)) / apart,
      down: (vertices[3 * i + 1]! - y) / apart,
    }
  }
  return undefined
}

test.each([
  ['bunny', 'hello', 0],
  ['noodle', 'buy', 0],
  ['callie', 'hello', 45],
] as const)('%s brings the hand up and down without a lurch', (id, cue, interrupt) => {
  const puppet = wake(id)
  puppet.speak('smile', cue, 'Good to see you.')
  let last: ReturnType<typeof palm>
  let speed: { x: number; y: number } | undefined
  let seen = 0
  try {
    for (let frame = 1; frame <= 165; frame++) {
      puppet.step(1 / 60)
      if (frame === interrupt) puppet.speak('serious', 'think', 'Wait a minute.')
      const wrist = palm(puppet, id, 0.75)
      if (last && wrist) {
        const x = wrist.out - last.out
        const y = wrist.down - last.down
        // The fastest wave covers about a quarter of the eye spacing per frame.
        expect(Math.hypot(x, y), `speed at ${frame}`).toBeLessThan(0.28)
        if (speed)
          expect(Math.hypot(x - speed.x, y - speed.y), `acceleration at ${frame}`).toBeLessThan(
            0.055,
          )
        speed = { x, y }
        seen++
      } else {
        speed = undefined
      }
      last = wrist
    }
    expect(seen).toBeGreaterThan(interrupt ? 50 : 90)
  } finally {
    puppet.free()
  }
})

test.each([
  ['claudia', 'back', 3.3],
  ['callie', 'hello', 3.3],
  ['woolly', 'back', 2.64],
] as const)('%s waves all the way to the fingertips', (id, cue, room) => {
  const { tempo } = actingOf(id)
  const puppet = wake(id)
  const [x, y, apart] = puppet.eyes as unknown as [number, number, number]
  puppet.camera(x - room * apart, y - 3 * apart, x + room * apart, y + 6 * apart)
  puppet.speak('smile', cue, 'Good to see you.')

  // Follow the same two points on the raised hand through an outward turn.
  let frame = 0
  const at = (beat: number) => {
    for (; frame < Math.round((60 * beat) / tempo); frame++) puppet.step(1 / 60)
    return { wrist: palm(puppet, id, 0.75)!.out, fingers: palm(puppet, id, 0.25)!.out }
  }
  const before = at(0.68)
  const outside = at(0.95)
  const after = at(1.25)
  puppet.free()
  for (const inside of [before, after]) {
    const wrist = outside.wrist - inside.wrist
    expect(wrist).toBeGreaterThan(0.14)
    expect(outside.fingers - inside.fingers).toBeGreaterThan(wrist + 0.08)
  }
})

test.each(hostIds)('the small drawing of %s uses the same tile boundaries', async (id) => {
  const { host } = sheets[`./art/${id}/sheets.json`]!
  const file = new URL(`./pictures/${id}/atlas-small.avif`, import.meta.url)
  const { width, height } = await sharp(readFileSync(file)).metadata()
  expect([width, height]).toEqual(host.size.map((length) => length / 2))
  const versions = [0.5, 1, 2] as const
  const pictures = versions.map((detail) => atlasOf(id, detail))
  expect(pictures.every(Boolean)).toBe(true)
  expect(new Set(pictures).size).toBe(versions.length)
})

test.each(hostIds)('the drawings of %s are twice as large as their sheets say', async (id) => {
  const { host, props } = sheets[`./art/${id}/sheets.json`]!
  for (const [name, { size }] of Object.entries({ atlas: host, props })) {
    const file = new URL(`./art/${id}/${name}.avif`, import.meta.url)
    const { width, height } = await sharp(readFileSync(file)).metadata()
    expect([width, height]).toEqual(size.map((length) => 2 * length))
  }
})
