/** Above this width the host gets a full column instead of a narrow strip. */
export const BROAD = '(min-width: 72rem)'

/** How much of a host can be seen: where the eyes are, and how far apart, in heights of the picture. */
export interface Shot {
  level: number
  apart: number
  /** The most that the eyes may be apart in widths, so that a narrow picture has all of it. */
  narrow?: number
  /** How far the face is from the left edge, in heights as well, if not in the middle. */
  left?: number
  /** The same in widths. */
  across?: number
}

/** The usual one, down to the chest. */
export const BUST: Shot = { level: 0.475, apart: 0.151, narrow: 0.19 }
/** The same for a low picture, so that words don't cover the face. */
export const LOW: Shot = { level: 0.4, apart: 0.128, narrow: 0.19 }
/** Everything that there is, in a place that may be as large as the screen. */
export const WHOLE: Shot = { level: 0.47, apart: 0.158, narrow: 0.19 }
/** For a place that is wide and low, with room for words. */
export const CLOSE: Shot = { level: 0.584, apart: 0.188, left: 0.56 }

/** Between the eyes, and how far they are apart, in units of a drawing. */
export interface Eyes {
  x: number
  y: number
  apart: number
}

/** Where a drawing is in a picture: how large a unit is, and where the corner. */
export interface View {
  scale: number
  x: number
  y: number
}

/** Below this, ears or horns would touch the edge. */
const HEADROOM = 0.025

/**
 * Puts the eyes where a shot wants them. Whoever has high ears moves down or away a little, and
 * in a tall picture everybody moves down until the drawing, which ends at `foot`, fills it.
 */
export function framing(
  eyes: Eyes,
  shot: Shot,
  width: number,
  height: number,
  foot = Infinity,
): View {
  const { level, apart, narrow, left, across = 0.5 } = shot
  const most = narrow ? (narrow * width) / height : Infinity
  const ratio = Math.min(Math.min(apart, most) / eyes.apart, level / eyes.y)
  const line = Math.max(level, eyes.y * ratio + HEADROOM)
  const scale = ratio * height
  const face = left ? left * height : across * width
  const y = Math.max(line * height - eyes.y * scale, height - foot * scale)
  return { scale, x: face - eyes.x * scale, y }
}

/**
 * Where a square picture of the bust has to be to look like a shot. It ends at the chest, so it
 * moves down if there would be a gap below it.
 */
export function hanging(eyes: Eyes, shot: Shot, width: number, height: number) {
  const own = framing(eyes, BUST, 1, 1)
  const view = framing(eyes, shot, width, height)
  const size = view.scale / own.scale
  return {
    size,
    x: view.x - own.x * size,
    y: Math.max(view.y - own.y * size, height - size),
  }
}
