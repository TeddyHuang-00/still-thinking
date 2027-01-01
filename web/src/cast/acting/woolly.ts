import type { Acting } from '../pkg/puppet'
import { comes, each } from '../props'

export default {
  tempo: 0.79,
  energy: 0.78,
  side: 1,
  lids: 0.12,
  both: { gesture: 'paw', delay: 0.11, up: 0.77 },
  rest: 'sway',
  cues: {
    hello: 'greetWide',
    back: 'waveWide',
    think: 'ponder',
    win: 'heart',
    boom: 'sink',
    buy: 'paw',
    poke: 'wink',
  },
  idles: [
    {
      lasts: 5.35,
      looks: {
        0: [-0.37, 0.46],
        1.1: [-0.26, 0.49],
        1.97: [0, 0.25, 0.99],
        3.16: [0, 0.26, 1],
        3.72: [0.27, -0.04],
        4.61: [0, 0],
      },
      beats: {
        0: { face: 'calm' },
        1.54: { face: 'shy', gesture: 'heart', weight: 0.43 },
        3.47: { face: 'smile', gesture: 'sway', weight: 0.47 },
      },
      props: [
        ...each(4, (i) => {
          const at = 0.9 + 0.37 * i
          const sway = i % 2 ? -0.05 : 0.05
          return {
            tile: 'steam',
            trail: 0.9,
            path: {
              [at]: [0, 0, 'cup'],
              [at + 0.5]: [sway, -0.6, 'cup'],
              [at + 1.1]: [1 + sway, 0.75],
              [at + 1.7]: [1 - sway, 0.1],
              [at + 2.2]: [1, -0.35],
            },
            fade: comes(at + 0.1, at + 0.8, at + 1.5, at + 2.2),
          }
        }),
      ],
    },
    {
      lasts: 4.21,
      looks: { 0: [0.64, -0.61], 1.32: [0.47, -0.16], 2.75: [0.58, 0.53], 3.56: [0, 0] },
      beats: {
        0: { face: 'wow', gesture: 'listen', weight: 0.6 },
        1.67: { face: 'smile', gesture: 'sway', weight: 0.51 },
        3.23: { face: 'calm' },
      },
      props: each(16, (i) => {
        const at = 0.1 + 0.09 * i
        const x = (i % 2 ? -1 : 1) * (1 + 0.14 * Math.sin(9 * i))
        return {
          tile: 'flake',
          path: {
            [at]: [x, -2.2],
            [at + 0.8]: [x + 0.12, -0.6],
            [at + 1.6]: [x - 0.1, 0.9],
            [at + 2.3]: [x, 2.1],
          },
          turn: { [at]: i, [at + 2.3]: i + 4 },
          size: { 0: 0.8 + 0.3 * Math.sin(5 * i) },
          fade: comes(at, at + 0.6, at + 1.5, at + 2.3),
        }
      }),
    },
  ],
  win: {
    lasts: 5,
    looks: {
      1.25: [0, 0],
      1.74: [0.48, 0.47],
      2.81: [0.75, -0.16],
      3.31: [0.54, -0.41],
      4.03: [0, 0],
    },
    beats: {
      0: { face: 'laugh', gesture: 'incline' },
      1.42: { face: 'shy' },
      2.24: { face: 'shy', gesture: 'paw', weight: 0.63 },
      3.27: { face: 'smile' },
    },
    props: [
      ...each(4, (i) => {
        const at = 0.9 + 0.37 * i
        const sway = i % 2 ? -0.05 : 0.05
        return {
          tile: 'steam',
          trail: 0.9,
          path: {
            [at]: [0, 0, 'cup'],
            [at + 0.5]: [sway, -0.6, 'cup'],
            [at + 1.1]: [0.9 + sway, 0.1],
            [at + 1.7]: [0.9 - sway, -0.55],
            [at + 2.2]: [0.9, -1.0],
          },
          fade: comes(at + 0.1, at + 0.8, at + 1.5, at + 2.2),
        }
      }),
      {
        tile: 'heart',
        path: { 2.35: [0.9, -0.6], 3.2: [0.9, -1], 4.3: [0.9, -1.55] },
        size: comes(2.35, 3.15, 3.4, 4.3),
        turn: { 2.35: -0.1, 3: 0.1, 3.6: -0.1, 4.3: 0.08 },
      },
    ],
  },
} satisfies Acting
