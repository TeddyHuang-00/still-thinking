import type { Puppet } from './pkg/puppet'
import type { View } from './shots'

const VERTEX = `#version 300 es
in vec3 vertex;
in vec2 place;
uniform vec4 camera;
out vec3 point;
void main() {
  // What can't be seen is outside of the picture.
  gl_Position = vertex.z <= 0. ? vec4(2., 2., 0., 1.) : vec4(vertex.xy * camera.xy + camera.zw, 0., 1.);
  point = vec3(place, vertex.z);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D sheet;
uniform float cutoff;
uniform vec3 shade;
in vec3 point;
out vec4 color;
void main() {
  color = texture(sheet, point.xy);
  // A part that fades keeps its outline until it is gone.
  if (color.a < cutoff) discard;
  if (shade.z > 0.) {
    vec2 d = shade.xy;
    float around = texture(sheet, point.xy + d).a + texture(sheet, point.xy - d).a
      + texture(sheet, point.xy + vec2(d.x, -d.y)).a + texture(sheet, point.xy + vec2(-d.x, d.y)).a;
    color = vec4(.14, .08, .19, 1.) * ((color.a * .4 + around * .15) * point.z * shade.z);
  } else {
    color *= point.z;
  }
}`

/** The pictures, in the order in which the player counts them. */
const HOST = 0
const PROPS = 1

/** The ways to draw something, as the player counts them. */
const OUTLINE = 1
const INSIDE = 2
const SHADE_LEFT = 3
const SHADE_RIGHT = 4

/** The shadow of a hand: how far away, in distances between the eyes, how strong, and how soft. */
const SHADE = { right: 0.023, down: 0.046, strength: 0.16, blur: 2 }
/** How much of a pixel has to be there to count as inside of an outline. */
const SOLID = 0.1
/** Pictures get smaller by halves, but no more often than the gaps between tiles allow. */
const HALVES = 3

interface Surface {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
}

/** A theme switch checks before fetching artwork. Reuse that context without
 * keeping it alive if the player changes their mind. */
let prepared: WeakRef<Surface> | undefined

export function canDraw(): boolean {
  const surface = takeSurface()
  if (!surface) return false
  prepared = new WeakRef(surface)
  return true
}

export function takeSurface(): Surface | undefined {
  const known = prepared?.deref()
  prepared = undefined
  if (known && !known.gl.isContextLost()) return known
  const canvas = document.createElement('canvas')
  try {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: true,
      powerPreference: 'low-power',
    })
    if (gl) return { canvas, gl }
  } catch {
    // The browser may deny access even though it has a graphics chip.
  }
}

/** Give the context back. Browsers only allow a few of them. */
export function releaseSurface({ gl }: Surface) {
  gl.getExtension('WEBGL_lose_context')?.loseContext()
}

/** Draws a puppet with the graphics chip, right from the lists in the memory of the player. */
export class Stage {
  /** Read capabilities before the first texture upload, which would otherwise have to finish. */
  readonly most: number
  readonly #anisotropy?: number
  readonly #gl: WebGL2RenderingContext
  readonly #uniforms: Record<'camera' | 'cutoff' | 'shade' | 'sheet', WebGLUniformLocation>
  readonly #vertices: WebGLBuffer
  readonly #places: WebGLBuffer
  readonly #pictures: (WebGLTexture | undefined)[] = []
  #size = [1, 1]

  get canvas() {
    return this.surface.canvas
  }

  constructor(
    readonly surface: Surface,
    readonly puppet: Puppet,
    readonly memory: WebAssembly.Memory,
  ) {
    const { gl } = surface
    this.#gl = gl
    this.most = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    this.#anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')?.TEXTURE_MAX_ANISOTROPY_EXT
    const program = this.#build()
    const uniform = (name: string) => gl.getUniformLocation(program, name)!
    this.#uniforms = {
      camera: uniform('camera'),
      cutoff: uniform('cutoff'),
      shade: uniform('shade'),
      sheet: uniform('sheet'),
    }
    const { buffer } = memory
    const count = puppet.vertexCount
    const list = (name: string, size: number, data: Float32Array) => {
      const id = gl.createBuffer()
      const at = gl.getAttribLocation(program, name)
      gl.bindBuffer(gl.ARRAY_BUFFER, id)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0)
      return id
    }
    this.#vertices = list('vertex', 3, new Float32Array(buffer, puppet.vertices, 3 * count))
    this.#places = list('place', 2, new Float32Array(buffer, puppet.texture, 2 * count))
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    const indices = new Uint16Array(buffer, puppet.indices, puppet.indexCount)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
    gl.enable(gl.BLEND)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE)
  }

  #build(): WebGLProgram {
    const gl = this.#gl
    const program = gl.createProgram()
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'shaders')
    }
    gl.useProgram(program)
    return program
  }

  /** Shows a picture, whose colours have been multiplied by how much can be seen. */
  #show(which: number, picture: ImageBitmap, halves = HALVES) {
    const gl = this.#gl
    gl.deleteTexture(this.#pictures[which] ?? null)
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + which)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, halves + 1, gl.RGBA8, picture.width, picture.height)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, picture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    // An arm that points at the viewer is squeezed in one direction only.
    if (this.#anisotropy !== undefined) gl.texParameteri(gl.TEXTURE_2D, this.#anisotropy, 4)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.#pictures[which] = texture
    picture.close()
  }

  /** The drawings, which may be so many times as large as usual. */
  showHost(picture: ImageBitmap, times = 1) {
    this.#size = [picture.width / times, picture.height / times]
    // The small sheet already uses one of the safe halvings between tiles.
    this.#show(HOST, picture, times < 1 ? HALVES - 1 : HALVES)
  }

  showProps(picture: ImageBitmap) {
    this.#show(PROPS, picture)
  }

  /** Changes how many pixels there are. The canvas is empty after that. */
  resize(width: number, height: number) {
    const { canvas } = this
    if (canvas.width === width && canvas.height === height) return
    canvas.width = width
    canvas.height = height
    this.#gl.viewport(0, 0, width, height)
  }

  draw({ scale, x, y }: View, apart: number) {
    const { canvas, puppet } = this
    const { camera, cutoff, shade, sheet } = this.#uniforms
    const gl = this.#gl
    this.#upload()
    const [right, down] = [(2 * scale) / canvas.width, (-2 * scale) / canvas.height]
    const [left, top] = [(2 * x) / canvas.width - 1, 1 - (2 * y) / canvas.height]
    const look = (dx = 0, dy = 0) =>
      gl.uniform4f(camera, right, down, left + dx * right, top + dy * down)
    look()
    gl.disable(gl.STENCIL_TEST)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)

    const batches = new Uint32Array(this.memory.buffer, puppet.batches, 4 * puppet.batchCount)
    for (let at = 0; at < batches.length; at += 4) {
      const [start, count, source, way] = batches.subarray(at, at + 4) as unknown as number[]
      if (!this.#pictures[source!]) continue
      gl.uniform1i(sheet, source!)
      const draw = () => gl.drawElements(gl.TRIANGLES, count!, gl.UNSIGNED_SHORT, 2 * start!)
      if (way === OUTLINE) {
        gl.enable(gl.STENCIL_TEST)
        gl.colorMask(false, false, false, false)
        gl.stencilFunc(gl.ALWAYS, 1, 1)
        gl.uniform1f(cutoff, SOLID)
        draw()
        gl.uniform1f(cutoff, 0)
        gl.colorMask(true, true, true, true)
        gl.disable(gl.STENCIL_TEST)
      } else if (way === INSIDE) {
        gl.enable(gl.STENCIL_TEST)
        gl.stencilFunc(gl.EQUAL, 1, 1)
        draw()
        gl.disable(gl.STENCIL_TEST)
      } else if (way === SHADE_LEFT || way === SHADE_RIGHT) {
        // Only darkens what is there already.
        const [width, height] = this.#size
        const side = way === SHADE_RIGHT ? 1 : -1
        look(-side * SHADE.right * apart, SHADE.down * apart)
        gl.uniform3f(shade, SHADE.blur / width!, SHADE.blur / height!, SHADE.strength)
        gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
        draw()
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.uniform3f(shade, 0, 0, 0)
        look()
      } else draw()
    }
  }

  /** Sends what has changed. The places in a picture only do for props, and for sleeves that turn. */
  #upload() {
    const { memory, puppet } = this
    const gl = this.#gl
    const [first, used] = [puppet.firstMoving, puppet.verticesInUse]
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#vertices)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(memory.buffer, puppet.vertices, 3 * used))
    if (used === first) return
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#places)
    const places = new Float32Array(memory.buffer, puppet.texture + 8 * first, 2 * (used - first))
    gl.bufferSubData(gl.ARRAY_BUFFER, 8 * first, places)
  }
}
