/** Red, green and blue from 0 to 1. */
export type Colour = readonly [number, number, number]

export interface Lamps {
  /** Where there is no light. */
  night: Colour
  near: Colour
  /** For what is further away. */
  far: Colour
  /** Whether light darkens the wall, because the wall is bright. */
  day: boolean
}

/** How transparent the panes are if nobody has asked for more. */
export const CLEAR = 0.4

const CORNERS = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`

/**
 * Sheets of light that hang one behind the other. Each has a sharp edge and gets lost on its
 * other side. All that moves are angles, which can go round for ever without losing precision.
 */
const SHEETS = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float turns[8];
uniform vec3 night, near, far;
uniform vec3 pointer;
uniform float day;
out vec4 colour;

void main() {
  vec2 at = (gl_FragCoord.xy * 2. - size) / sqrt(size.x * size.y);
  vec2 hand = at - pointer.xy;
  float close = pointer.z * exp(-dot(hand, hand) * 3.5);

  vec3 light = vec3(0);
  vec3 bright = night;
  for (int i = 0; i < 5; i++) {
    float n = float(i);
    float slope = .62 + .16 * sin(turns[0] + n * 1.9) + n * .07;
    vec2 p = mat2(cos(slope), -sin(slope), sin(slope), cos(slope)) * at;
    p += .11 * sin(p.yx * vec2(1.7, 1.3) + vec2(turns[1], turns[2]) + n * 2.4);

    // The edge bends slowly, and folds in smaller waves on top of that.
    float edge = .34 * sin(p.x * 1.15 + turns[3] + n * 1.3)
      + .13 * sin(p.x * 2.6 - turns[4] + n * 2.9)
      + .045 * sin(p.x * 5.3 + turns[5] + n * 4.1);
    float depth = p.y - edge - (n - 2.) * .46 + close * .07;

    // Out of focus here, in focus there.
    float focus = .5 + .5 * sin(p.x * .9 + turns[6] + n * 2.2);
    float blur = mix(.012, .16, focus * focus);
    float reach = .2 + .3 * (.5 + .5 * sin(p.x * 1.4 - turns[7] + n * 1.7));
    float sheet = smoothstep(-blur, blur, depth) * exp(-max(depth, 0.) / reach);
    float rim = exp(-abs(depth) / (blur * .8 + .006)) * (1. - focus) * .55;

    float along = .5 + .5 * sin(p.x * .8 + n * 2.1 + turns[2]);
    vec3 dye = mix(near, far, clamp(n * .16 + along * .45 - .1, 0., 1.));
    float amount = (sheet * .62 + rim) * (.45 + .55 * along);
    light = 1. - (1. - light) * (1. - dye * amount);
    bright = mix(bright, mix(dye, vec3(1), .3), amount * .62);
  }
  light += near * close * .16;

  // Letters lie on this, so it never gets brighter than they can bear.
  vec3 dark = night + light * (1. - night);
  float shine = dot(dark * dark, vec3(.213, .715, .072));
  float most = .13 + .11 * (1. - exp(-max(shine - .13, 0.) / .11));
  dark *= sqrt(min(1., most / max(shine, .001)));
  bright += close * .06;
  colour = vec4(mix(dark, bright, day), 1);
}`

/** How far each angle turns within a second. None is a multiple of another one. */
const SPEEDS = [0.0313, 0.0471, 0.0397, 0.0733, 0.0911, 0.1277, 0.0571, 0.0839]
const FULL_TURN = 2 * Math.PI

/** Draws less sharply before it gets slow. */
const SCALES = [0.5, 0.34, 0.2]

/** Whether the processor does the drawing. Not every browser admits it. */
function isSoftware(gl: WebGL2RenderingContext): boolean {
  let name = String(gl.getParameter(gl.RENDERER))
  if (name.startsWith('WebKit')) {
    const more = gl.getExtension('WEBGL_debug_renderer_info')
    if (more) name = String(gl.getParameter(more.UNMASKED_RENDERER_WEBGL))
  }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
}

export class Light {
  #turns = SPEEDS.map(() => Math.random() * FULL_TURN)
  #lamps: Lamps
  #shown: Lamps
  #hand = { x: 0, y: 0, light: 0 }
  #aim = { x: 0, y: 0, light: 0 }
  #scale = 0
  /** Whether this is hard work, so that the light should only move if it has to. */
  #weak: boolean
  #late = 0
  #last = 0
  #frame = 0
  #places: Record<
    'size' | 'turns' | 'night' | 'near' | 'far' | 'pointer' | 'day',
    WebGLUniformLocation | null
  >

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    program: WebGLProgram,
    lamps: Lamps,
    weak: boolean,
  ) {
    this.#lamps = lamps
    this.#shown = lamps
    this.#weak = weak
    if (weak) this.#scale = SCALES.length - 1
    const place = (name: string) => gl.getUniformLocation(program, name)
    this.#places = {
      size: place('size'),
      turns: place('turns'),
      night: place('night'),
      near: place('near'),
      far: place('far'),
      pointer: place('pointer'),
      day: place('day'),
    }
  }

  /** Nothing if this browser cannot draw it. */
  static on(canvas: HTMLCanvasElement, lamps: Lamps): Light | undefined {
    const wish: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
    }
    const fast = canvas.getContext('webgl2', { ...wish, failIfMajorPerformanceCaveat: true })
    const gl = fast ?? canvas.getContext('webgl2', wish)
    if (!gl) return undefined
    const weak = !fast || isSoftware(gl)
    const program = gl.createProgram()
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, CORNERS],
      [gl.FRAGMENT_SHADER, SHEETS],
    ] as const) {
      const shader = gl.createShader(kind)
      if (!shader) return undefined
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined
    gl.useProgram(program)
    return new Light(canvas, gl, program, lamps, weak)
  }

  /** Other lamps get bright while the ones before go out. */
  shine(lamps: Lamps, still: boolean) {
    this.#lamps = lamps
    if (still) {
      this.stop()
      this.#shown = lamps
      this.draw()
    } else this.start()
  }

  /** Where the pointer is on the page, or nothing if there is none. */
  point(x?: number, y?: number) {
    if (x === undefined || y === undefined) {
      this.#aim.light = 0
      return
    }
    const { innerWidth: width, innerHeight: height } = window
    const unit = Math.sqrt(width * height)
    this.#aim = { x: (2 * x - width) / unit, y: (height - 2 * y) / unit, light: 1 }
    // It appears where the pointer is, and only follows from then on.
    if (this.#hand.light < 0.01) this.#hand = { ...this.#aim, light: this.#hand.light }
  }

  start() {
    if (this.#frame) return
    this.#last = 0
    const step = (now: number) => {
      this.#frame = requestAnimationFrame(step)
      const wait = document.hasFocus() ? 1000 / 24 : 1000 / 12
      const past = now - this.#last
      // Screens don't keep time to the millisecond.
      if (past < wait - 4) return
      this.#last = now
      // The first frame, or the first since somebody looked elsewhere.
      if (past > 1000) return
      this.#watch(past > wait * 1.7)
      this.#move(past / 1000)
      this.draw(SCALES[this.#scale])
      if (this.#weak && this.#settled()) {
        this.stop()
        this.draw()
      }
    }
    this.#frame = requestAnimationFrame(step)
  }

  stop() {
    cancelAnimationFrame(this.#frame)
    this.#frame = 0
  }

  /** Whether the light has the colours that it should have. */
  #settled(): boolean {
    const [from, to] = [this.#shown, this.#lamps]
    return (['night', 'near', 'far'] as const).every((name) =>
      from[name].every((part, at) => Math.abs(part - to[name][at]!) < 0.004),
    )
  }

  #watch(late: boolean) {
    this.#late = Math.max(0, this.#late + (late ? 1 : -0.25))
    if (this.#late < 20) return
    this.#late = 0
    if (this.#scale < SCALES.length - 1) this.#scale += 1
    else this.#weak = true
  }

  #move(seconds: number) {
    this.#turns = this.#turns.map((turn, at) => (turn + SPEEDS[at]! * seconds) % FULL_TURN)
    const near = (speed: number) => 1 - Math.exp(-speed * seconds)
    const blend = (from: Colour, to: Colour) =>
      from.map((part, at) => part + (to[at]! - part) * near(3.5)) as unknown as Colour
    const [from, to] = [this.#shown, this.#lamps]
    this.#shown = {
      night: blend(from.night, to.night),
      near: blend(from.near, to.near),
      far: blend(from.far, to.far),
      day: to.day,
    }
    for (const part of ['x', 'y', 'light'] as const) {
      this.#hand[part] += (this.#aim[part] - this.#hand[part]) * near(4)
    }
  }

  /** Takes its time for a picture that stays. */
  draw(scale = SCALES[0]!) {
    const { gl, canvas } = this
    const [at, lamps, hand] = [this.#places, this.#shown, this.#hand]
    const width = Math.max(1, Math.round(innerWidth * scale))
    const height = Math.max(1, Math.round(innerHeight * scale))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    gl.uniform2f(at.size, width, height)
    gl.uniform1fv(at.turns, this.#turns)
    gl.uniform3fv(at.night, lamps.night)
    gl.uniform3fv(at.near, lamps.near)
    gl.uniform3fv(at.far, lamps.far)
    gl.uniform3f(at.pointer, hand.x, hand.y, hand.light)
    gl.uniform1f(at.day, lamps.day ? 1 : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
