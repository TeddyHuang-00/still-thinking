import type { Drawing, Gesture, HandArc } from './pkg/puppet'

/** Eyes that are shut for a short while, all the way or only as far as `much` */
const shut = (much = 1) => ({ 0.13: much, 0.47: much, 0.82: 0 })

/** What body and head do. Curves are `{ seconds: value }`, and begin and end at rest. */
const moves = {
  /** A small bow of the head */
  incline: {
    lasts: 1.36,
    body: {
      dip: { 0.12: -0.09, 0.44: 0.56, 0.96: -0.06 },
      lift: { 0.12: 0.18, 0.51: -0.79, 1.04: 0.12 },
      squint: { 0.45: 0.42, 0.74: 0 },
      cant: { 0.78: 0.034 },
    },
  },
  /** An ear for whoever speaks */
  listen: {
    lasts: 1.65,
    body: {
      cant: { 0.32: 0.107, 0.81: 0.081, 1.24: -0.012 },
      glance: { 0.11: 0.46, 0.55: 0.37, 0.92: -0.08 },
      arch: { 0.18: 0.58, 0.87: 0.1 },
      shift: { 0.55: 0.32 },
    },
  },
  /** Along a line, and to the next one */
  read: {
    lasts: 2.06,
    body: {
      glance: { 0.15: -0.39, 0.53: -0.32, 0.7: 0.19, 1: 0.36, 1.42: 0 },
      dip: { 0.39: 0.31, 1.15: 0.27, 1.51: -0.06 },
      squint: { 0.43: 0.24, 1.07: 0.22, 1.48: 0 },
      cant: { 0.86: -0.058 },
      lift: { 0.94: -0.28, 1.47: 0.22 },
    },
  },
  /** First from afar, and then closer */
  study: {
    lasts: 2.15,
    body: {
      glance: { 0.21: -0.68, 0.93: -0.55, 1.27: 0.35, 1.78: 0.08 },
      dip: { 0.38: -0.62, 0.91: -0.47, 1.53: 0.49 },
      cant: { 0.59: -0.12, 1.34: 0.075 },
      ask: { 0.24: 0.81, 1.08: 0.56 },
      squint: { 1.18: 0.04, 1.5: 0.42, 1.86: 0 },
    },
  },
  /** Weighs one thing against another */
  ponder: {
    lasts: 2.27,
    body: {
      glance: { 0.18: 0.51, 0.74: 0.48, 1.32: -0.24 },
      dip: { 0.37: -0.52, 0.94: -0.24, 1.43: 0.29 },
      cant: { 0.54: 0.095, 0.93: 0.11, 1.64: -0.045 },
      shift: { 0.42: 0.46, 1.53: -0.12 },
      squint: { 1.13: 0.12, 1.4: 0.55 },
    },
  },
  /** Leans out to see more */
  peek: {
    lasts: 1.49,
    body: {
      glance: { 0.11: 0.28, 0.61: 0.23, 0.77: -0.11 },
      shift: { 0.4: 0.69, 0.64: 0.64, 1.18: -0.13 },
      cant: { 0.33: 0.099, 0.74: 0.078, 1.12: -0.035 },
      lift: { 0.25: 0.6, 0.66: 0.27 },
      arch: { 0.17: 0.47 },
    },
  },
  /** An eyebrow says it all */
  arch: {
    lasts: 1.66,
    body: {
      dip: { 0.18: -0.21, 0.81: -0.19, 1.32: 0.16 },
      cant: { 0.27: -0.086, 0.91: -0.066, 1.34: 0.014 },
      ask: { 0.17: 0.95, 0.97: 0.63 },
      squint: { 0.32: 0.2, 1: 0.14 },
      glance: { 0.09: -0.27, 0.7: -0.2, 0.92: 0 },
    },
  },
  /** From one side to the other */
  sway: {
    lasts: 2.3,
    body: {
      cant: { 0.48: -0.076, 1.43: 0.086 },
      shift: { 0.73: -0.48, 1.66: 0.47 },
      lift: { 0.56: 0.48, 1.22: -0.34, 1.78: 0.31 },
      glance: { 0.22: -0.3, 0.64: -0.32, 1.14: 0.33, 1.55: 0.22 },
    },
  },
  /** Sits up at once */
  perk: {
    lasts: 1.04,
    body: {
      dip: { 0.18: -0.28, 0.43: 0.23, 0.75: -0.12 },
      lift: { 0.18: 0.96, 0.44: -0.24, 0.7: 0.31 },
      cant: { 0.39: -0.056 },
      arch: { 0.15: 0.59, 0.62: 0.05 },
    },
  },
  /** Can hardly stay on the chair */
  bounce: {
    lasts: 1.33,
    body: {
      lift: { 0.1: -0.34, 0.29: 1, 0.47: -0.34, 0.66: 0.76, 0.83: -0.12, 1.02: 0.23 },
      dip: { 0.22: -0.17, 0.46: 0.36, 0.64: -0.17, 0.91: 0.19 },
      cant: { 0.29: 0.06, 0.67: -0.07, 0.95: -0.025 },
    },
  },
  /** Throws the hair back */
  toss: {
    lasts: 1.52,
    body: {
      shift: { 0.15: -0.24, 0.64: 0.68, 1.21: -0.12 },
      cant: { 0.2: -0.062, 0.52: 0.12, 0.96: 0.046, 1.28: -0.024 },
      lift: { 0.14: -0.31, 0.42: 1, 0.86: 0.26 },
      dip: { 0.19: 0.11, 0.59: -0.37, 1.1: 0.081 },
    },
  },
  /** Did not see that coming */
  startle: {
    lasts: 1.35,
    body: {
      lift: { 0.14: 1, 0.38: -0.6, 0.84: -0.32 },
      dip: { 0.16: -0.19, 0.57: 0.34 },
      arch: { 0.12: 0.88, 0.41: -0.3 },
      shift: { 0.31: -0.46 },
      cant: { 0.24: -0.083, 0.64: 0.031 },
    },
  },
  /** All air goes out */
  sink: {
    lasts: 1.82,
    body: {
      lift: { 0.17: 0.28, 0.61: -0.94, 1.23: -0.7 },
      cant: { 0.54: 0.046 },
      dip: { 0.13: -0.09, 0.61: 0.22 },
      squint: { 0.64: 0.24 },
      glance: { 0.34: -0.28, 0.98: -0.25 },
    },
  },
  /** Shakes the head at it */
  huff: {
    lasts: 1.16,
    body: {
      glance: { 0.1: -0.38, 0.29: 0.34, 0.49: -0.22, 0.7: 0.09 },
      cant: { 0.14: -0.076, 0.34: 0.049, 0.56: -0.049, 0.83: -0.011 },
      lift: { 0.28: 0.72, 0.55: -0.41, 0.84: 0.19 },
      squint: { 0.46: 0.19 },
    },
  },
  /** Makes itself small */
  duck: {
    lasts: 1.34,
    body: {
      lift: { 0.11: 0.27, 0.33: -0.89, 0.71: 0.16 },
      dip: { 0.28: 0.26, 0.76: -0.27 },
      cant: { 0.31: 0.064, 0.9: -0.028 },
      squint: { 0.26: 0.67, 0.64: 0.04 },
    },
  },
  /** Looks away for a moment */
  avert: {
    lasts: 1.84,
    body: {
      glance: { 0.11: -0.52, 0.68: -0.41, 1.02: 0.1 },
      shift: { 0.63: -0.55, 1.43: 0.14 },
      cant: { 0.42: -0.078 },
      squint: { 0.31: 0.46, 1.02: 0.04 },
      dip: { 0.47: 0.22 },
    },
  },
  wink: {
    lasts: 1.2,
    body: {
      wink: { 0.18: 1, 0.45: 1, 0.64: 0 },
      // Even while laughing, the other eye stays open.
      joy: shut(-1),
      arch: { 0.18: 0.47 },
      cant: { 0.28: 0.11, 0.75: -0.029 },
      lift: { 0.24: 0.86, 0.54: -0.12 },
      shift: { 0.45: 0.55 },
    },
  },
  /** A real bow */
  thank: {
    lasts: 1.36,
    body: {
      bow: { 0.16: 0.06, 0.5: 1, 0.67: 0.97, 1.19: 0 },
      dip: { 0.09: -0.12, 0.42: 0.76, 0.65: 0.63, 1.05: -0.09, 1.31: 0 },
      lift: { 0.14: 0.21, 0.64: -0.93, 0.8: -0.74, 1.19: 0.1 },
      cant: { 0.38: -0.058, 0.71: -0.038, 1.1: 0.021 },
    },
  },
  /** A wink in the middle of something else */
  glint: {
    lasts: 0.82,
    accent: true,
    body: { wink: { 0.18: 1, 0.45: 1, 0.64: 0 }, arch: { 0.18: 0.38, 0.74: 0 } },
  },
  /** Shuts the eyes */
  laugh: { lasts: 1.24, body: { joy: shut() } },
} satisfies Record<string, Gesture>

/** A hand joins in. */
const raise = (
  drawing: Drawing,
  move: keyof typeof moves,
  arc: Omit<HandArc, 'drawing'>,
): Gesture => ({
  ...moves[move],
  hand: { drawing, ...arc },
})

/** Everything that somebody can do. To add something, give it a name here and use it in any acting. */
export const gestures: Record<string, Gesture> = {
  ...moves,
  /** The shoulder lifts first. Each turn carries the forearm and wrist together. */
  wave: raise('palm', 'peek', {
    there: 0.55,
    up: 0.98,
    until: 1.59,
    across: 0.12,
    turn: { 0.31: -0.34, 0.58: 0.76, 0.84: -1, 1.12: 0.9, 1.39: -0.69, 1.71: 0.23, 2.05: 0 },
    sweep: 0.146,
  }),
  greet: raise('palm', 'sway', {
    there: 0.55,
    up: 0.909,
    until: 1.37,
    across: -0.045,
    turn: { 0.36: -0.29, 0.62: 0.72, 0.94: -0.91, 1.27: 0.56, 1.62: -0.18, 1.89: 0 },
    sweep: 0.119,
  }),
  /** Both of these again, with an elbow that stays away from a wide hood */
  waveWide: raise('palm', 'peek', {
    there: 0.55,
    up: 0.978,
    until: 1.59,
    across: -0.61,
    turn: { 0.31: -0.14, 0.59: 0.71, 0.87: -0.9, 1.17: 0.83, 1.46: -0.58, 1.8: 0.17, 2.06: 0 },
    sweep: 0.132,
  }),
  greetWide: raise('palm', 'sway', {
    there: 0.55,
    up: 0.952,
    until: 1.37,
    across: -0.58,
    turn: { 0.36: -0.17, 0.62: 0.62, 0.94: -0.94, 1.29: 0.51, 1.64: -0.13, 1.9: 0 },
    sweep: 0.113,
  }),
  heart: raise('knuckles', 'incline', {
    there: 0.55,
    up: 0.763,
    until: 1.56,
    across: 0.86,
    turn: { 0.29: 0.12, 0.84: 0.27, 1.43: 0.2, 1.98: 0.075 },
  }),
  cheer: raise('fist', 'bounce', {
    there: 0.55,
    up: 1,
    until: 1.23,
    across: 0.21,
    turn: { 0.31: 0.39, 0.57: -0.26, 0.96: 0.12, 1.46: -0.03 },
    drop: 0.17,
    sweep: 0.09,
  }),
  flourish: raise('knuckles', 'toss', {
    there: 0.55,
    up: 0.93,
    until: 1.41,
    across: 0.12,
    turn: { 0.35: 0.58, 0.85: -0.67, 1.23: -0.39, 1.9: 0 },
  }),
  salute: raise('palm', 'toss', {
    there: 0.55,
    up: 0.93,
    until: 1.41,
    across: 0.09,
    turn: { 0.35: -0.41, 0.79: 0.91, 1.19: -0.89, 1.67: 0.14, 1.9: 0 },
    sweep: 0.153,
  }),
  hint: raise('point', 'read', {
    up: 0.88,
    until: 1.48,
    across: 0.32,
    turn: { 0.5: 0.1, 0.93: -0.17, 1.22: 0.06, 1.64: -0.1 },
  }),
  idea: raise('point', 'perk', {
    up: 0.99,
    until: 1.07,
    across: 0.07,
    turn: { 0.33: -0.52, 0.59: 0.23, 0.83: -0.12, 1.11: 0 },
  }),
  adjust: raise('point', 'arch', {
    there: 0.355,
    up: 0.948,
    until: 1.13,
    across: 0.475,
    turn: { 0.42: -0.15, 0.66: -0.29, 1.01: -0.14, 1.3: 0 },
  }),
  consider: {
    ...raise('point', 'avert', {
      up: 0.816,
      until: 1.51,
      across: 0.8,
      turn: { 0.46: -0.04, 1: 0.12, 1.43: 0.04 },
    }),
    body: { ...moves.avert.body, squint: { 0.18: 0.21, 0.46: 0 } },
  },
  pump: raise('fist', 'perk', {
    there: 0.55,
    up: 0.94,
    until: 0.89,
    across: 0.43,
    turn: { 0.37: 0.18, 0.61: -0.12, 1.18: 0.19 },
    sweep: 0.09,
  }),
  protest: raise('fist', 'huff', {
    there: 0.55,
    up: 0.86,
    until: 0.86,
    across: 0.27,
    turn: { 0.27: 0.16, 0.53: -0.14, 0.93: 0.2 },
    drop: 0.17,
    sweep: 0.09,
  }),
  paw: raise('fist', 'peek', {
    there: 0.55,
    up: 0.865,
    until: 1.21,
    across: 0.48,
    turn: { 0.33: 0.57, 0.66: -0.21, 0.92: 0.34, 1.35: 0.19 },
    sweep: 0.09,
  }),
}
