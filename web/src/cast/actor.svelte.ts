import { prefersReducedMotion } from 'svelte/motion'
import { atlasOf, propsOf, stillOf } from './art'
import type { HostId } from './hosts'
import { Pace } from './pace'
import type { Cue, Face, Puppet } from './pkg/puppet'
import { lasts, wake } from './player'
import { framing, type Eyes, type Shot, type View } from './shots'
import { Stage } from './stage'

/** Frames each second while something happens, and otherwise. Breathing needs fewer. */
const LIVELY = 60
const QUIET = 30
/** How long hair and clothes go on moving after a word or a glance, in seconds. */
const SETTLES = 1.6
/** How far away something has to be until eyes and head can't turn any more, in units of a drawing. */
const REACH = 430
/** Pixels for each one of the page, and all of them together. */
const DENSITY = { least: 1.25, most: 2 }
const PIXELS = 1_800_000

/** Somebody who is there and can act. */
interface Cast {
  id: HostId
  puppet: Puppet
  eyes: Eyes
  /** Without it, there is only a picture. */
  stage?: Stage
  /** What can be seen of them. */
  layer: HTMLElement
}

/** Where things are in a picture, from 0 to 1 each way. */
export type Places = Record<string, [x: number, y: number]>
/** Finds the things around a host, in a picture that is so many times as wide as high. */
type Things = (host: HostId, aspect: number) => Places

interface Place {
  element: HTMLElement
  shot: () => Shot
  things: Things
}

/** For how long a place may be gone before it counts, in ms. A new page has one at once. */
const LEAVES_AFTER = 250

/** A picture whose decoding holds up nothing else */
async function picture(url: string): Promise<ImageBitmap> {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`${answer.status} for ${url}`)
  return createImageBitmap(await answer.blob(), { premultiplyAlpha: 'premultiply' })
}

/**
 * The host on the screen. There is only one, whatever the page looks like: whoever wants to
 * show the host makes a place, and the last one gets it. Browsers limit how many canvases
 * can be drawn on by the graphics chip, and moving this one costs nothing.
 */
class Actor {
  /** Who is there. Somebody else may still be on the way. */
  id = $state<HostId>()
  /** The line that is being spoken, and how much of it has been said. */
  line = $state('')
  said = $state('')
  #root?: HTMLElement
  #places: Place[] = []
  #cast?: Cast
  #wanted?: HostId
  #view?: View
  #pace = new Pace()
  #request?: number
  #seen = false
  #before = 0
  #next = 0
  /** Until when there is something to look at closely. */
  #lively = 0
  #pointer?: PointerEvent
  #gone?: AbortController
  #sight?: IntersectionObserver
  #size?: ResizeObserver

  /** Whether a line is still being spoken. */
  get speaks() {
    return this.line !== '' && this.said !== this.line
  }

  /** Whether anybody can see it move. */
  get #moves() {
    return this.#seen && !document.hidden && !prefersReducedMotion.current
  }

  /** Takes the place of whoever was there. */
  async enter(id: HostId) {
    if (id === this.#wanted) return
    this.#wanted = id
    try {
      await this.#appear(id)
    } catch (error) {
      // The next wish may be the same one, once there is a connection.
      if (id === this.#wanted) this.#wanted = undefined
      throw error
    }
  }

  async #appear(id: HostId) {
    const [{ puppet, memory }, atlas] = await Promise.all([wake(id), picture(atlasOf(id))])
    // The player may have asked for somebody else in the meantime.
    if (id !== this.#wanted) return puppet.free()
    const [x, y, apart] = puppet.eyes as unknown as [number, number, number]
    const canvas = document.createElement('canvas')
    const next: Cast = { id, puppet, eyes: { x, y, apart }, layer: canvas }
    try {
      next.stage = new Stage(canvas, puppet, memory)
      next.stage.showHost(atlas)
      this.#watch(next, memory)
      void this.#furnish(next)
    } catch {
      this.#freeze(next)
    }
    const before = this.#cast
    this.#cast = next
    this.id = id
    this.line = this.said = ''
    this.#root?.replaceChildren(next.layer)
    if (before) this.#dismiss(before)
    puppet.still('smile')
    this.#fit()
    if (before && !prefersReducedMotion.current) {
      const from = { translate: '0 24%', opacity: 0 }
      next.layer.animate([from, {}], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
    }
    this.#start()
  }

  /** What somebody only needs now and then can come later, or not at all. */
  async #furnish(cast: Cast) {
    const url = propsOf(cast.id)
    if (!url) return
    const props = await picture(url).catch(() => undefined)
    if (props && cast === this.#cast) cast.stage?.showProps(props)
  }

  /** A graphics chip may forget everything, for example while a laptop sleeps. */
  #watch(cast: Cast, memory: WebAssembly.Memory) {
    const canvas = cast.stage!.canvas
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      if (cast !== this.#cast) return
      this.#freeze(cast)
      this.#root?.replaceChildren(cast.layer)
    })
    canvas.addEventListener('webglcontextrestored', async () => {
      const atlas = await picture(atlasOf(cast.id)).catch(() => undefined)
      if (!atlas || cast !== this.#cast) return
      cast.stage = new Stage(canvas, cast.puppet, memory)
      cast.stage.showHost(atlas)
      cast.layer = canvas
      this.#root?.replaceChildren(canvas)
      this.#fit()
      void this.#furnish(cast)
    })
  }

  /** Shows a picture of somebody who can't move. */
  #freeze(cast: Cast) {
    const image = new Image()
    image.alt = ''
    image.src = stillOf(cast.id)
    cast.layer = image
    cast.stage = undefined
  }

  #dismiss({ stage, puppet }: Cast) {
    stage?.leave()
    puppet.free()
  }

  /** Makes a face and a gesture, and says something, or nothing. Returns how long that takes. */
  act(face: Face, cue: Cue, line = ''): number {
    const cast = this.#cast
    const seconds = cast ? lasts(line) : 0
    // A face alone would end what is being said.
    if (!cast || (!line && this.speaks)) return seconds
    if (line) this.line = line
    if (!this.#moves || !cast.stage) {
      this.#ask()
      this.said = this.line
      cast.puppet.still(face)
      this.#draw()
      return seconds
    }
    if (line) this.said = ''
    cast.puppet.speak(face, cue, line)
    this.#liven(seconds + SETTLES)
    return seconds
  }

  /** A place to be. An attachment, so that it ends with the element. */
  readonly at =
    (shot: () => Shot, things: Things = () => ({})) =>
    (element: HTMLElement) => {
      this.#open()
      const place = { element, shot, things }
      this.#places.push(place)
      this.#settle()
      return () => {
        this.#places = this.#places.filter((other) => other !== place)
        if (this.#places.length > 0) return this.#settle()
        setTimeout(() => this.#places.length === 0 && this.#close(), LEAVES_AFTER)
      }
    }

  /** Goes to the last place that there is. */
  #settle() {
    this.#places.at(-1)!.element.append(this.#root!)
    this.#fit()
    this.#ask()
  }

  /** Asks whether anybody can see it. There is always an answer, even if nothing has changed. */
  #ask() {
    if (!this.#root) return
    this.#sight!.unobserve(this.#root)
    this.#sight!.observe(this.#root)
  }

  #open() {
    if (this.#root) return
    this.#root = document.createElement('div')
    this.#root.className = 'actor'
    this.#root.setAttribute('aria-hidden', 'true')
    if (this.#cast) this.#root.append(this.#cast.layer)
    this.#sight = new IntersectionObserver((entries) => {
      // Whoever moves to another place is gone and back, and may be told of both at once.
      this.#seen = entries.at(-1)!.isIntersecting
      this.#start()
    })
    this.#size = new ResizeObserver(() => this.#fit())
    this.#size.observe(this.#root)
    this.#gone = new AbortController()
    const { signal } = this.#gone
    const options = { passive: true, signal }
    const follow = (event: PointerEvent) => (this.#pointer = event)
    addEventListener('pointermove', follow, options)
    addEventListener('pointerdown', follow, options)
    document.addEventListener('pointerleave', () => this.#cast?.puppet.look(0, 0, 1), options)
    document.addEventListener('visibilitychange', () => this.#start(), options)
  }

  /** Nobody wants to see it any more, so that its memory can be used for something else. */
  #close() {
    this.#gone?.abort()
    this.#sight?.disconnect()
    this.#size?.disconnect()
    this.#root?.remove()
    if (this.#request !== undefined) cancelAnimationFrame(this.#request)
    this.#request = undefined
    if (this.#cast) this.#dismiss(this.#cast)
    this.#cast = this.#wanted = this.#root = this.#view = undefined
    this.#seen = false
    this.id = undefined
    this.line = this.said = ''
  }

  /** Finds out how large the picture is, and tells the player what can be seen in it. */
  #fit() {
    const [cast, place] = [this.#cast, this.#places.at(-1)]
    const { width = 0, height = 0 } = this.#root?.getBoundingClientRect() ?? {}
    if (!cast?.stage || !place || !width || !height) return
    const { least, most } = DENSITY
    const dense = Math.min(most, Math.max(least, devicePixelRatio))
    const all = PIXELS * this.#pace.effort.pixels
    const ratio = Math.min(
      dense * Math.sqrt(this.#pace.effort.pixels),
      Math.sqrt(all / (width * height)),
    )
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
    cast.stage.resize(w, h)
    const view = framing(cast.eyes, place.shot(), w, h)
    this.#view = view
    cast.puppet.camera(-view.x / view.scale, (w - view.x) / view.scale, (h - view.y) / view.scale)
    for (const [name, [x, y]] of Object.entries(place.things(cast.id, w / h))) {
      cast.puppet.place(name, (x * w - view.x) / view.scale, (y * h - view.y) / view.scale)
    }
    this.#draw()
  }

  #draw() {
    const { stage, eyes } = this.#cast ?? {}
    if (stage && this.#view) stage.draw(this.#view, eyes!.apart)
  }

  #liven(seconds: number) {
    this.#lively = Math.max(this.#lively, performance.now() + seconds * 1000)
  }

  /** Begins to move, unless it does already or nobody could see it. */
  #start() {
    if (this.#request !== undefined || !this.#moves || !this.#cast) return
    this.#before = this.#next = performance.now()
    this.#request = requestAnimationFrame(this.#tick)
  }

  readonly #tick = (now: number) => {
    this.#request = undefined
    if (!this.#moves || !this.#cast) {
      // Nobody has to wait for the rest of a line.
      this.said = this.line
      return
    }
    this.#request = requestAnimationFrame(this.#tick)
    if (now + 0.5 < this.#next) return
    const { puppet } = this.#cast
    const lively = now < this.#lively || this.#pointer !== undefined || puppet.busy
    const period = 1 / Math.min(lively ? LIVELY : QUIET, this.#pace.effort.fps)
    // Counts from when it should have been drawn, or it would be late every time.
    this.#next = Math.max(now, this.#next + period * 1000)
    const seconds = Math.max(0, now - this.#before) / 1000
    this.#before = now
    this.#glance()
    puppet.step(Math.min(0.1, seconds))
    if (this.speaks) this.said = this.line.slice(0, puppet.said())
    if (this.#pace.took(seconds, period)) this.#fit()
    else this.#draw()
  }

  #holds({ clientX, clientY }: PointerEvent, { left, right, top, bottom }: DOMRect) {
    return clientX > left && clientX < right && clientY > top && clientY < bottom
  }

  /** Follows the pointer with the eyes. Once a frame at most, since this measures the page. */
  #glance() {
    const [event, view] = [this.#pointer, this.#view]
    this.#pointer = undefined
    if (!event || !view) return
    const { puppet, eyes, stage } = this.#cast!
    const box = this.#root!.getBoundingClientRect()
    const scale = (stage?.canvas.width ?? 0) / box.width / view.scale
    if (!scale) return
    const x = (event.clientX - box.left) * scale - view.x / view.scale - eyes.x
    const y = (event.clientY - box.top) * scale - view.y / view.scale - eyes.y
    // A finger is gone soon after, and so is what it has touched.
    const hold = event.pointerType === 'touch' ? 1.5 : 5
    if (event.type === 'pointerdown' && this.#holds(event, box)) puppet.hear(x)
    puppet.look(x / Math.hypot(x, REACH), y / Math.hypot(y, REACH * 0.86), hold)
    this.#liven(0.8)
  }
}

export const actor = new Actor()
