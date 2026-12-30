import type { Dial, Face } from './pkg/puppet'

/** What each face asks for, apart from its mouth. This is also their order in pictures. */
export const expressions: Record<Face, Partial<Record<Dial, number>>> = {
  calm: { quirk: 1, tilt: -0.07, smile: 0.15 },
  smile: { smile: 0.82 },
  laugh: { smile: 1, brow: 0.55, blush: 0.58, ears: 0.09, nod: -0.18 },
  wow: { brow: 1.2, ears: 0.11, nod: -0.12, tilt: -0.054 },
  sad: { smile: -1, slant: 0.19, brow: -0.24, blush: 0.4, ears: -0.13, down: 1, tilt: 0.08 },
  shy: { smile: 0.58, slant: 0.09, blush: 1, ears: -0.075, down: 0.76, tilt: 0.096 },
  pout: {
    smile: -0.78,
    slant: -0.25,
    brow: -0.62,
    quirk: 0.8,
    blush: 0.77,
    ears: -0.09,
    tilt: -0.06,
  },
  serious: { slant: -0.18, brow: -0.45, tilt: -0.022, smile: -0.22 },
}

export const faces = Object.keys(expressions) as Face[]
