import type { Acting } from '../pkg/puppet'
import { comes, glimmer } from '../props'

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
          0.95: [-0.75, 1.3],
          1.3: [-0.65, 1.58],
          1.6: [-0.35, 1.46],
          1.9: [-0.05, 1.6],
          2.2: [0.25, 1.46],
          2.55: [0.55, 1.54],
          2.68: [0.62, 1.3],
          2.8: [0.66, 1.52],
          3.5: [0.85, 0.75],
        },
        size: { 0: 0.84 },
        turn: { 1.3: 0.1, 1.6: 0.2, 1.9: 0.06, 2.2: 0.2, 2.55: 0.08, 3.5: -0.15 },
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
