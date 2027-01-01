import type { Acting } from '../pkg/puppet'
import { comes, each, glimmer } from '../props'

export default {
  tempo: 0.88,
  energy: 0.77,
  side: -1,
  lids: 0.025,
  rest: 'incline',
  cues: {
    hello: 'heart',
    back: 'flourish',
    think: 'hint',
    win: 'incline',
    boom: 'avert',
    buy: 'greet',
    poke: 'duck',
  },
  idles: [
    {
      lasts: 4.05,
      looks: {
        0: [-0.61, 0.22],
        1: [-0.51, 0.28],
        1.21: [0.58, 0.31],
        2.2: [0.48, 0.33],
        2.5: [-0.37, 0.22],
        3.27: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'study', weight: 0.53 },
        1.24: { face: 'serious' },
        2.85: { face: 'smile', gesture: 'incline', weight: 0.52 },
      },
      props: [glimmer('pendant0.tip', 0.5), glimmer('pendant1.tip', 1.6)],
    },
    {
      lasts: 3.85,
      looks: { 0: [0.67, -0.54], 1.21: [0.52, -0.38], 2.57: [0.29, 0.45], 3.22: [0, 0] },
      beats: {
        0: { face: 'smile', gesture: 'listen', weight: 0.64 },
        1.74: { face: 'calm', gesture: 'sway', weight: 0.61 },
      },
      props: [
        {
          tile: 'wisteria',
          path: {
            0.1: [1, -0.1, 'top'],
            0.6: [1, 1.06, 'top'],
            2.0: [1, 1.06, 'top'],
            2.8: [1, -0.2, 'top'],
          },
          turn: { 0.1: 0.2, 0.7: 0.02, 1.3: 0.17, 1.9: 0.05 },
          fade: comes(0.1, 0.5, 2.0, 2.8),
        },
        ...each(9, (i) => {
          const at = 0.45 + 0.1 * i
          const x = 1 * (1 + 0.1 * Math.sin(9 * i))
          return {
            tile: 'petal',
            frames: [6, 7 + (i % 3)],
            path: {
              [at]: [x, 1.84, 'top'],
              [at + 0.6]: [x + 0.13, 3.1, 'top'],
              [at + 1.2]: [x - 0.1, 4.3, 'top'],
              [at + 1.8]: [x + 0.06, 5.5, 'top'],
            },
            turn: { [at]: i, [at + 1.8]: i + 3 },
            size: { 0: 0.8 },
            fade: comes(at, at + 0.4, at + 1.2, at + 1.8),
          }
        }),
        glimmer('pendant1.tip', 1.2),
      ],
    },
  ],
  win: {
    lasts: 4.4,
    looks: {
      0.99: [0, 0],
      1.35: [0.58, -0.3],
      1.91: [0.54, -0.23],
      2.27: [-0.57, -0.21],
      3.14: [0, 0],
    },
    beats: {
      1.14: { face: 'calm' },
      2.08: { face: 'smile' },
      2.57: { face: 'smile', gesture: 'heart', weight: 0.59 },
    },
    props: [
      {
        tile: 'wisteria',
        path: {
          0.93: [1, -0.1, 'top'],
          1.43: [1, 1.06, 'top'],
          2.63: [1, 1.06, 'top'],
          3.43: [1, -0.2, 'top'],
        },
        turn: { 0.93: 0.2, 1.53: 0.02, 2.13: 0.17, 2.73: 0.05 },
        fade: comes(0.93, 1.33, 2.63, 3.43),
      },
      {
        tile: 'wisteria',
        path: { 1.6: [-1, -2.9], 2.1: [-1, -1.75], 3.1: [-1, -1.75], 3.9: [-1, -3] },
        turn: { 1.6: 0.2, 2.2: 0.02, 2.8: 0.17, 3.4: 0.05 },
        fade: comes(1.6, 2.0, 3.1, 3.9),
      },
      ...each(14, (i) => {
        const at = 1.3 + 0.1 * i
        const x = (i % 2 ? -1 : 1) * (1 + 0.1 * Math.sin(9 * i))
        return {
          tile: 'petal',
          frames: [6, 7 + (i % 3)],
          path: {
            [at]: [x, 1.84, 'top'],
            [at + 0.6]: [x + 0.13, 3.1, 'top'],
            [at + 1.2]: [x - 0.1, 4.3, 'top'],
            [at + 1.8]: [x + 0.06, 5.5, 'top'],
          },
          turn: { [at]: i, [at + 1.8]: i + 3 },
          size: { 0: 0.8 },
          fade: comes(at, at + 0.4, at + 1.2, at + 1.8),
        }
      }),
      glimmer('pendant1.tip', 2.05),
      glimmer('pendant0.tip', 3),
    ],
  },
} satisfies Acting
