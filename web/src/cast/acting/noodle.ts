import type { Acting, Prop, Stop } from '../pkg/puppet'
import { comes, each, glimmer } from '../props'

export default {
  tempo: 1.09,
  energy: 0.98,
  side: -1,
  lids: 0.035,
  both: { gesture: 'paw', delay: 0.115, up: 0.84 },
  rest: 'listen',
  cues: {
    hello: 'perk',
    back: 'cheer',
    think: 'hint',
    win: 'toss',
    boom: 'startle',
    buy: 'wave',
    poke: 'paw',
  },
  idles: [
    {
      lasts: 4.37,
      looks: {
        0: [-0.62, -0.31],
        0.65: [-0.83, -0.51],
        1.59: [-0.73, -0.49],
        1.94: [-0.56, -0.36],
        2.45: [0.75, -0.41],
        3.32: [0.8, -0.39],
        3.95: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'listen' },
        1.45: { face: 'smile', gesture: 'sway', weight: 0.66 },
        3.03: { face: 'wow', gesture: 'perk', weight: 0.6 },
      },
      props: [
        ...['night', 'cream'].map((tile, i): Prop => {
          const at = i ? 2.05 : 0.15
          // With both paws on the sill
          const spot: Stop = i ? [0, 0.049, 'far cabin'] : [0, 0.034, 'cabin']
          return {
            tile,
            behind: true,
            peeks: true,
            path: { [at]: spot, [at + 2]: spot },
            part: comes(at, at + 0.46, at + 1.42, at + 1.97),
            turn: { [at]: 0, [at + 0.4]: 0.05, [at + 0.9]: -0.06, [at + 1.4]: 0.05 },
          }
        }),
      ],
    },
    {
      lasts: 3.63,
      looks: {
        0: [0.22, 0.24],
        0.8: [0.16, -0.15, 0.89],
        1.31: [0.11, -0.21, 0.94],
        1.76: [-0.41, -0.23],
        2.97: [0, 0],
      },
      beats: {
        0: { face: 'smile', gesture: 'paw' },
        1.77: { face: 'calm', gesture: 'toss', weight: 0.56 },
      },
      props: [glimmer('clip', 1.7)],
    },
  ],
  win: {
    lasts: 4.25,
    looks: {
      0.83: [0, 0],
      1.23: [-0.83, 0.27],
      1.97: [0.01, 0.6],
      2.61: [0.8, 0.08],
      3.26: [0, 0],
    },
    beats: { 1.11: { face: 'wow', gesture: 'peek' }, 2.57: { face: 'smile', gesture: 'paw' } },
    props: [
      glimmer('flower', 0.75),
      ...each(9, (i) => {
        const u = i / 8
        const at = 1.05 + 0.18 * i
        const x = 1.73 * u - 0.87
        const y = 1.42 + 0.35 * Math.sin(Math.PI * u) - 0.65 * u ** 5 + (i % 2 ? 0.09 : -0.09)
        return {
          tile: 'paw',
          path: { [at]: [x, y], [at + 1.25]: [x, y] },
          size: { [at]: 0, [at + 0.17]: 0.85, [at + 0.3]: 0.76, [at + 0.7]: 0.8, [at + 1.25]: 0 },
          turn: { 0: 1.94 - 1.61 * u * u + 0.13 * Math.sin(4 * i) },
        }
      }),
      glimmer('clip', 2.75, 1.1),
    ],
  },
} satisfies Acting
