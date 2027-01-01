import type { Acting, Stop } from '../pkg/puppet'
import { comes, glimmer } from '../props'

/** How high the signature is, in even steps from its left end to the right one */
const line = [2.08, 2.09, 1.985, 2.08, 2.17, 2.02, 1.9, 2.05, 2.11, 2.11, 1.9, 2.055, 2.05, 2.05]
/** When the ink gets there. It starts and ends gently. */
const written = (step: number) =>
  1.3 + 1.3 * (0.5 - Math.sin(Math.asin(1 - (2 * step) / (line.length - 1)) / 3))
/** Where the feather is when the tip of its nib is there, a little turned */
const nib = (x: number, y: number): Stop => [(x + 0.37) / 2.25, y - 0.495]

export default {
  tempo: 0.82,
  energy: 0.67,
  side: 1,
  lids: 0.11,
  rest: 'avert',
  cues: {
    hello: 'incline',
    back: 'greet',
    think: 'consider',
    win: 'bounce',
    boom: 'sink',
    buy: 'heart',
    poke: 'duck',
  },
  idles: [
    {
      lasts: 4.66,
      looks: {
        0: [-0.4, 0.53],
        1.26: [0.36, 0.59],
        1.44: [-0.35, 0.68],
        2.7: [0.42, 0.74],
        3.3: [0.5, 0.7],
        4.03: [0, 0],
      },
      beats: {
        0: { face: 'serious', gesture: 'read' },
        2.64: { face: 'calm', gesture: 'consider' },
        3.88: { face: 'smile' },
      },
      props: [glimmer('gem', 2.5)],
    },
    {
      lasts: 3.33,
      looks: { 0: [0.4, -0.26], 1.13: [0.48, -0.3], 1.51: [0.29, 0.53], 2.76: [0, 0] },
      beats: {
        0: { face: 'calm', gesture: 'ponder' },
        1.42: { face: 'serious' },
        2.66: { face: 'smile' },
      },
    },
  ],
  win: {
    lasts: 4.05,
    looks: {
      1.17: [0, 0],
      1.54: [-0.62, 0.41],
      2.56: [0.64, 0.45],
      2.85: [0.63, 0.51],
      3.38: [0, 0],
    },
    beats: { 1.22: { face: 'calm' }, 2.49: { face: 'smile', gesture: 'incline', weight: 0.83 } },
    props: [
      glimmer('gem', 0.85),
      {
        tile: 'signature',
        path: { 0: [-0.2, 2.06] },
        part: { 1.3: 0, 2.6: 1 },
      },
      {
        tile: 'stop',
        path: { 2.75: [0.52, 2], 9: [0.52, 2] },
        size: { 2.75: 0, 2.88: 1.25, 3: 1 },
      },
      // The feather writes, lifts, and sets the full stop.
      {
        tile: 'quill',
        path: {
          0.95: nib(-2.1, 1.7),
          ...Object.fromEntries(
            line.map((y, step) => [written(step), nib(0.212 * step - 1.83, y)]),
          ),
          2.68: nib(1.08, 1.8),
          2.8: nib(1.17, 1.98),
          3.5: nib(1.7, 1.2),
        },
        size: { 0: 0.84 },
        turn: { 0: 0.1 },
        fade: comes(0.95, 1.25, 2.95, 3.5),
      },
      {
        tile: 'glimmer',
        path: { 2.72: [0.52, 2], 3.42: [0.52, 2] },
        size: { 2.72: 0, 2.95: 0.9, 3.42: 0 },
      },
    ],
  },
} satisfies Acting
