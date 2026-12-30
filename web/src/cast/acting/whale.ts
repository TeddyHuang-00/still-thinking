import type { Acting } from '../pkg/puppet'
import { comes, each, glimmer } from '../props'

export default {
  tempo: 0.95,
  energy: 0.92,
  side: 1,
  lids: 0,
  rest: 'sway',
  cues: {
    hello: 'greet',
    back: 'wave',
    think: 'sway',
    win: 'flourish',
    boom: 'sink',
    buy: 'heart',
    poke: 'duck',
  },
  idles: [
    {
      lasts: 4.6,
      looks: {
        0: [0.63, 0.49],
        0.91: [0.69, 0.23],
        2.5: [0.53, -0.52],
        3.18: [0.61, -0.86],
        3.86: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'listen' },
        2.69: { face: 'wow' },
        3.49: { face: 'smile', gesture: 'incline', weight: 0.45 },
      },
      props: each(9, (i) => {
        const at = 0.25 + 0.19 * i
        const x = 1.02 + 0.13 * Math.sin(5 * i)
        const size = i ? 0.24 + 0.07 * ((i * 7) % 5) : 1.15
        return {
          tile: 'bubble',
          path: {
            [at]: [x, 1.9],
            [at + 0.8]: [x + 0.09, 0.9],
            [at + 1.6]: [x - 0.09, -0.2],
            [at + 2.4]: [x + 0.06, -1.25],
            [at + 3]: [x, -2],
          },
          // The first one bursts in front of her.
          size: {
            [at]: 0,
            [at + 0.4]: size,
            [at + 2.7]: size * 1.25,
            [at + 3]: size * (i ? 1.3 : 2),
          },
          fade: comes(at, at + 0.3, at + 2.72, at + 3),
        }
      }),
    },
    {
      lasts: 3.85,
      looks: { 0: [-0.68, -0.18], 1: [-0.43, -0.16], 2.56: [0.67, 0.18], 3.35: [0, 0] },
      beats: {
        0: { face: 'smile', gesture: 'sway' },
        2.55: { face: 'calm', gesture: 'listen', weight: 0.42 },
      },
    },
  ],
  win: {
    lasts: 5.45,
    looks: {
      0.24: [0, 0],
      0.52: [0.83, -0.56],
      1.57: [0.49, -0.75],
      2.24: [0, -0.91],
      3.41: [-0.83, -0.51],
      4.04: [0, 0],
    },
    beats: {
      0: { face: 'wow', gesture: 'listen' },
      1.49: { face: 'smile', gesture: 'sway', weight: 0.65 },
      3.6: { face: 'laugh', gesture: 'flourish', weight: 1 },
    },
    props: [
      {
        tile: 'whale',
        behind: true,
        path: {
          0.1: [2.6, -0.6, 'right'],
          1.6: [0.9, -1.55],
          2.9: [-0.4, -1.75],
          4.75: [-2.7, -0.8, 'left'],
        },
        turn: { 0.1: 0.13, 1.6: 0.08, 2.9: -0.03, 4.75: -0.14 },
        size: { 0: 1.05 },
        wave: { by: 0.16, rate: 0.52, count: 0.55 },
      },
      ...each(9, (i) => {
        const at = 0.3 + 0.17 * i
        const y = 0.55 * Math.sin(4 * i)
        return {
          tile: 'fish',
          behind: true,
          path: {
            [at]: [0.6, y - 0.2, 'right'],
            [at + 1.6]: [0, y - 0.95],
            [at + 3.2]: [-0.6, y - 0.1, 'left'],
          },
          turn: { [at]: 0.16, [at + 1.6]: 0, [at + 3.2]: -0.16 },
          size: { 0: 1 + 0.35 * Math.sin(6 * i) },
        }
      }),
      ...each(10, (i) => {
        const at = 1 + 0.17 * i
        const x = (i % 2 ? -1 : 1) * (1 + 0.16 * Math.sin(3 * i))
        return {
          tile: 'bubble',
          path: { [at]: [x, 2.3], [at + 1]: [x + 0.08, 0.3], [at + 2.1]: [x, -1.8] },
          size: { 0: 0.2 + 0.08 * ((i * 11) % 7) },
          fade: comes(at, at + 0.4, at + 1.4, at + 2.1),
        }
      }),
      glimmer('stone', 2.8, 1.3),
    ],
  },
} satisfies Acting
