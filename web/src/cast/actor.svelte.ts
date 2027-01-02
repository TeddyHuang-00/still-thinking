import { prefersReducedMotion } from 'svelte/motion'
import { isSparing } from '../sparing'
import { Album } from './album'
import { atlasOf, type Detail, eyesOf, initialDetail, propsOf, stillOf, usePortrait } from './art'
import type { HostId } from './hosts'
import { Pace } from './pace'
import type { Cue, Face, Puppet } from './pkg/puppet'
import { lasts, wake } from './player'
import { framing, hanging, type Eyes, type Shot, type View } from './shots'
import { releaseSurface, Stage, takeSurface } from './stage'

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
/** The same for a picture that is only drawn once. */
const STILL_DENSITY = { ...DENSITY, most: 2.5 }
const STILL_PIXELS = 6_000_000
/** A texture is sharp enough until a drawing unit covers this many pixels.
 * The finest drawings can be taller than 4096 pixels. */
const ENLARGE_AT = 1.2
const SHEET_SIZE = 4096
/** How long an expression stays after the last word, or if there was none, in seconds. */
const KEEPS = 7

/** Somebody who is there and can act. */
interface Cast {
  id: HostId
  signal: AbortSignal
  puppet?: Puppet
  eyes: Eyes
  /** Without it, there is only one picture. */
  stage?: Stage
  /** What can be seen of them while they move. */
  layer: HTMLElement
  /** What they do while they hold still. */
  pose: [face: Face, cue?: Cue]
  /** Resolution on screen, and whether a sharper copy is on its way. */
  detail: Detail
  refining?: boolean
}

/** Where things are in a picture, from 0 to 1 each way. */
export type Places = Record<string, [x: number, y: number]>
/** Finds the things around a host, in a picture that is so many times as wide as high. */
export type Things = (host: HostId, aspect: number) => Places

/** A place to be on the page */
export interface Place {
  shot: () => Shot
  things?: Things
  /** Whether there are only pictures, one for each expression, that fade into each other. */
  still?: boolean
}

/** For how long a place may be gone before it counts, in ms. A new page has one at once. */
const LEAVES_AFTER = 250

/** A picture whose decoding holds up nothing else */
async function picture(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const answer = await fetch(url, { signal })
  if (!answer.ok) throw new Error(`${answer.status} for ${url}`)
  return createImageBitmap(await answer.blob(), { premultiplyAlpha: 'premultiply' })
}

/**
 * The host on the screen. There is only one, whatever the page looks like: whoever wants to
 * show the host makes a place, and the last one gets it. Browsers limit how many canvases
 * can be drawn on by the graphics chip, and moving this one costs nothing.
 */
class Actor {
  /** The line that is being spoken, and how much of it has been said. */
  line = $state('')
  said = $state('')
  #root?: HTMLElement
  #places: (Place & { element: HTMLElement })[] = []
  #album?: Album
  #cast?: Cast
  #wanted?: { id: HostId; portrait: boolean; ready: Promise<void>; request: AbortController }
  #view?: View
  #pace = new Pace()
  #request?: number
  #seen = false
  #before = 0
  #next = 0
  /** Whether all of a line can be read already, though it is still being spoken. */
  #ahead = false
  /** Until when there is something to look at closely. */
  #lively = 0
  /** Until somebody who holds still looks friendly again */
  #rest?: ReturnType<typeof setTimeout>
  #pointer?: PointerEvent
  #gone?: AbortController
  #sight?: IntersectionObserver
  #size?: ResizeObserver

  /** Whether a line is still being spoken. */
  get speaks() {
    return this.line !== '' && this.said !== this.line
  }

  get #still() {
    return !!this.#places.at(-1)?.still || prefersReducedMotion.current
  }

  /** Whether anybody can see what goes on. */
  get #shown() {
    return this.#seen && !document.hidden
  }

  /** What can be seen now. */
  get #layer() {
    const cast = this.#cast
    return cast?.stage && this.#still ? this.#album?.element : cast?.layer
  }

  /** Takes the place of whoever was there. */
  enter(id: HostId) {
    const portrait = usePortrait()
    const last = this.#wanted
    if (last?.id === id && last.portrait === portrait) {
      // Without WebGL a stream can skip the puppet, but the same host in
      // the visual novel needs it to let the player finish a line.
      const needsSpeech = !portrait && this.#still && this.#cast?.id === id && !this.#cast.puppet
      if (!needsSpeech) return last.ready
    }
    last?.request.abort()
    const request = new AbortController()
    const ready = this.#appear(id, portrait, request.signal)
    this.#wanted = { id, portrait, ready, request }
    return ready
  }

  /** A failed download or unavailable WebGL leaves a portrait and the dialogue. */
  async #prepare(cast: Cast) {
    const { id, signal } = cast
    const surface = takeSurface()
    if (!surface) {
      // The visual novel still uses the actor to pace its text, without the drawings.
      if (this.#still) cast.puppet = (await wake(id).catch(() => undefined))?.puppet
      return
    }
    const [player, atlas] = await Promise.allSettled([
      wake(id),
      picture(atlasOf(id, cast.detail), signal),
    ])
    // Building a puppet and uploading its texture can each take several
    // frames. Give the browser a turn to paint the board and handle input.
    await new Promise<void>((resume) => setTimeout(resume, 0))
    // Either half can arrive after the other failed or the player left.
    if (signal.aborted || player.status === 'rejected' || atlas.status === 'rejected') {
      if (player.status === 'fulfilled') player.value.puppet.free()
      if (atlas.status === 'fulfilled') atlas.value.close()
      releaseSurface(surface)
      return
    }

    const { puppet, memory } = player.value
    cast.puppet = puppet
    try {
      cast.stage = new Stage(surface, puppet, memory)
      cast.stage.showHost(atlas.value, cast.detail)
      cast.layer = surface.canvas
      this.#watch(cast, memory)
    } catch {
      atlas.value.close()
      releaseSurface(surface)
      cast.stage = undefined
    }
  }

  async #appear(id: HostId, portrait: boolean, signal: AbortSignal) {
    const next: Cast = {
      id,
      signal,
      detail: initialDetail(),
      eyes: eyesOf(id),
      layer: new Image(),
      pose: ['smile'],
    }
    if (!portrait) await this.#prepare(next)
    if (signal.aborted) return this.#dismiss(next)
    if (!next.stage) this.#freeze(next)
    const before = this.#cast
    this.#cast = next
    if (next.stage) void this.#furnish(next)
    this.line = this.said = ''
    if (before) this.#dismiss(before)
    this.#fit(!!before)
    if (before && next.stage && !this.#still) {
      const from = { translate: '0 24%', opacity: 0 }
      next.layer.animate([from, {}], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
    }
    this.#start()
  }

  /** What somebody only needs now and then can come later, or not at all. */
  async #furnish(cast: Cast) {
    const url = propsOf(cast.id)
    if (!url) return
    const props = await picture(url, cast.signal).catch(() => undefined)
    if (cast.signal.aborted || cast !== this.#cast || !cast.stage) props?.close()
    else if (props) cast.stage.showProps(props)
  }

  /** Keep the existing texture until the enlarged view has a sharper one. */
  async #refine(cast: Cast, scale: number) {
    const { stage } = cast
    if (!stage || cast.refining || stage.most < SHEET_SIZE || isSparing()) return
    const detail = scale > ENLARGE_AT && stage.most >= 2 * SHEET_SIZE ? 2 : 1
    if (detail <= cast.detail) return
    cast.refining = true
    const atlas = await picture(atlasOf(cast.id, detail), cast.signal).catch(() => undefined)
    if (cast.signal.aborted || cast !== this.#cast || stage !== cast.stage) return atlas?.close()
    cast.refining = false
    if (!atlas) return
    stage.showHost(atlas, detail)
    cast.detail = detail
    // The player may have enlarged it again while the file was arriving.
    this.#fit()
  }

  /** A graphics chip may forget everything, for example while a laptop sleeps. */
  #watch(cast: Cast, memory: WebAssembly.Memory) {
    const { canvas, puppet, surface } = cast.stage!
    const { signal } = cast
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault()
        if (cast !== this.#cast) return
        this.#freeze(cast)
        this.#fit()
      },
      { signal },
    )
    canvas.addEventListener(
      'webglcontextrestored',
      async () => {
        const atlas = await picture(atlasOf(cast.id, cast.detail), signal).catch(() => undefined)
        if (!atlas || signal.aborted || cast !== this.#cast) return atlas?.close()
        try {
          cast.stage = new Stage(surface, puppet, memory)
          cast.stage.showHost(atlas, cast.detail)
        } catch {
          atlas.close()
          releaseSurface(surface)
          cast.stage = undefined
          return
        }
        cast.refining = false
        cast.layer = canvas
        this.#fit()
        this.#start()
        void this.#furnish(cast)
      },
      { signal },
    )
  }

  /** Shows a picture of somebody who can't move. */
  #freeze(cast: Cast) {
    const image = cast.layer instanceof HTMLImageElement ? cast.layer : new Image()
    image.alt = ''
    image.src = stillOf(cast.id)
    cast.layer = image
    cast.stage = undefined
  }

  #hang({ eyes, layer }: Cast, shot: Shot, width: number, height: number) {
    const { size, x, y } = hanging(eyes, shot, width, height)
    Object.assign(layer.style, {
      width: `${size}px`,
      height: `${size}px`,
      left: `${x}px`,
      top: `${y}px`,
    })
  }

  #dismiss({ stage, puppet }: Cast) {
    if (stage) releaseSurface(stage.surface)
    puppet?.free()
  }

  /** Makes a face and a gesture, and says something, or nothing. Returns how long that takes. */
  act(face: Face, cue: Cue, line = ''): number {
    const cast = this.#cast
    if (!cast?.puppet) {
      if (line) this.line = this.said = line
      // Leave an instant line on screen long enough to read it.
      return line ? Math.max(2, Array.from(line).length / 14) : 0
    }
    const seconds = lasts(line)
    // A face alone would end what is being said.
    if (!line && this.speaks) return seconds
    // Whoever wants to have less going on, or can't see it, gets all of the words at once.
    const told = this.#goes(cast) && !prefersReducedMotion.current
    if (line) {
      this.line = line
      this.said = told ? '' : line
      this.#ahead = !told
    }
    if (told && !this.#still) {
      cast.puppet.speak(face, cue, line)
      cast.pose = ['smile']
      this.#liven(seconds + SETTLES)
      return seconds
    }
    this.#ask()
    if (line) cast.puppet.say(line)
    this.#pose(cast, face, cue)
    this.#start()
    clearTimeout(this.#rest)
    this.#rest = setTimeout(
      () => cast === this.#cast && this.#still && this.#pose(cast, 'smile'),
      (seconds + KEEPS) * 1000,
    )
    return seconds
  }

  /** Holds still, and fades from what was there before. */
  #pose(cast: Cast, face: Face, cue?: Cue) {
    const [before, how] = cast.pose
    if (face === before && cue === how) return
    cast.pose = [face, cue]
    cast.puppet?.pose(face, cue)
    this.#draw(true)
  }

  /** Shows the rest of a line to somebody who reads faster than others speak. */
  finish() {
    this.#ahead = true
    this.said = this.line
  }

  /** Goes to a place. An attachment, so that it ends with the element. */
  readonly at = (where: Place) => (element: HTMLElement) => {
    this.#open()
    const place = { ...where, element }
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
    this.#album = new Album()
    this.#root.setAttribute('aria-hidden', 'true')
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
    document.addEventListener('pointerleave', () => this.#cast?.puppet?.look(0, 0, 1), options)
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
    clearTimeout(this.#rest)
    if (this.#cast) this.#dismiss(this.#cast)
    this.#wanted?.request.abort()
    this.#cast = this.#wanted = this.#root = this.#view = this.#album = undefined
    this.#seen = false
    this.line = this.said = ''
  }

  /** Finds out how large the picture is, and tells the player what can be seen in it. */
  #fit(fades = false) {
    const [cast, place, layer] = [this.#cast, this.#places.at(-1), this.#layer]
    if (layer && this.#root?.firstChild !== layer) this.#root?.replaceChildren(layer)
    const { width = 0, height = 0 } = this.#root?.getBoundingClientRect() ?? {}
    if (!cast || !place || !width || !height) return
    if (!cast.stage) return this.#hang(cast, place.shot(), width, height)
    const { least, most } = this.#still ? STILL_DENSITY : DENSITY
    const dense = Math.min(most, Math.max(least, devicePixelRatio))
    const [all, share] = this.#still ? [STILL_PIXELS, 1] : [PIXELS, this.#pace.effort.pixels]
    const ratio = Math.min(dense * Math.sqrt(share), Math.sqrt((all * share) / (width * height)))
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
    cast.stage.resize(w, h)
    const { puppet } = cast.stage
    const view = framing(cast.eyes, place.shot(), w, h, puppet.foot)
    this.#view = view
    const [left, top] = [-view.x / view.scale, -view.y / view.scale]
    puppet.camera(left, top, left + w / view.scale, top + h / view.scale)
    for (const [name, [x, y]] of Object.entries(place.things?.(cast.id, w / h) ?? {})) {
      puppet.place(name, (x * w - view.x) / view.scale, (y * h - view.y) / view.scale)
    }
    if (this.#still) puppet.pose(...cast.pose)
    this.#draw(fades)
    if (view.scale > ENLARGE_AT * cast.detail) void this.#refine(cast, view.scale)
  }

  #draw(fades = false) {
    const { stage, eyes } = this.#cast ?? {}
    if (!stage || !this.#view) return
    stage.draw(this.#view, eyes!.apart)
    if (this.#still) this.#album?.show(stage.canvas, fades && this.#shown)
  }

  #liven(seconds: number) {
    this.#lively = Math.max(this.#lively, performance.now() + seconds * 1000)
  }

  /** Whether somebody can go on with anything. Words need no drawing. */
  #goes(cast = this.#cast) {
    return this.#shown && !!cast?.puppet && (this.#still || !!cast.stage)
  }

  /** Whether there is something to do in every frame. */
  get #busy() {
    return this.#goes() && (!this.#still || (this.speaks && !this.#ahead))
  }

  /** Begins to move, unless it does already or nobody could see it. */
  #start() {
    if (this.#request !== undefined || !this.#busy) return
    this.#before = this.#next = performance.now()
    this.#request = requestAnimationFrame(this.#tick)
  }

  readonly #tick = (now: number) => {
    this.#request = undefined
    if (!this.#busy) {
      // Nobody has to wait for the rest of a line.
      this.said = this.line
      return
    }
    this.#request = requestAnimationFrame(this.#tick)
    const puppet = this.#cast!.puppet!
    if (this.#still) {
      puppet.talk(Math.max(0, now - this.#before) / 1000)
      this.#before = now
      this.said = this.line.slice(0, puppet.said())
      return
    }
    if (now + 0.5 < this.#next) return
    const lively = now < this.#lively || this.#pointer !== undefined || puppet.busy
    const period = 1 / Math.min(lively ? LIVELY : QUIET, this.#pace.effort.fps)
    // Counts from when it should have been drawn, or it would be late every time.
    this.#next = Math.max(now, this.#next + period * 1000)
    const seconds = Math.max(0, now - this.#before) / 1000
    this.#before = now
    this.#glance()
    puppet.step(Math.min(0.1, seconds))
    if (this.speaks && !this.#ahead) this.said = this.line.slice(0, puppet.said())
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
    const { eyes, stage } = this.#cast!
    if (!stage) return
    const { puppet } = stage
    const box = this.#root!.getBoundingClientRect()
    // A window that closes has no size any more, and nobody could look away from nowhere again.
    if (!box.width) return
    const scale = stage.canvas.width / box.width / view.scale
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
