import type { Acting, Prop } from '../pkg/puppet'
import { comes, each, glimmer } from '../props'

export default {
  tempo: 0.93,
  energy: 0.81,
  side: -1,
  lids: 0.14,
  rest: 'listen',
  cues: {
    hello: 'greet',
    back: 'wave',
    think: 'listen',
    win: 'pump',
    boom: 'sink',
    buy: 'heart',
    poke: 'duck',
  },
  idles: [
    {
      lasts: 5.25,
      looks: {
        0: [-0.21, 0.14],
        1: [-0.08, 0.4, 0.61],
        1.27: [0, 0.23, 0.28],
        2.15: [0, 0.53, 1],
        3.37: [0, 0.66, 1],
        3.57: [-0.72, -0.38],
        4.33: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'sway', weight: 0.38 },
        1.76: { face: 'calm', gesture: 'sink', weight: 0.52 },
        3.44: { face: 'wow', gesture: 'startle', weight: 0.86 },
        4.17: { face: 'shy' },
        4.73: { face: 'smile' },
      },
      props: [glimmer('bell.tip', 3.45)],
    },
    {
      lasts: 3.37,
      looks: { 0: [0.73, -0.36], 1.1: [0.61, -0.23], 1.29: [-0.62, -0.17], 2.68: [0, 0] },
      beats: {
        0: { face: 'wow', gesture: 'listen' },
        1.31: { face: 'calm', gesture: 'arch' },
        2.54: { face: 'smile' },
      },
    },
  ],
  win: {
    lasts: 3.8,
    looks: {
      0.98: [0, 0],
      1.21: [-0.71, -0.6],
      1.81: [-0.7, -0.54],
      2.04: [0.72, -0.49],
      2.91: [0, 0],
    },
    beats: {
      1.12: { face: 'wow', gesture: 'listen' },
      1.96: { face: 'smile' },
      2.81: { face: 'smile', gesture: 'glint' },
    },
    props: [
      ...[1.07, 1.92].flatMap((at, i): Prop[] => {
        const side = i ? 1 : -1
        const path: Prop['path'] = {
          [at]: [0, 0, `ear${i}`],
          [at + 0.45]: [side, -1.2],
          [at + 1]: [side, -1.42],
          [at + 1.65]: [side, -1.65],
        }
        return [
          {
            tile: 'chime',
            path,
            size: comes(at, at + 0.35, at + 1, at + 1.65),
            // It rings, and then hangs still.
            turn: {
              [at]: 0,
              [at + 0.12]: 0.62,
              [at + 0.34]: -0.45,
              [at + 0.56]: 0.32,
              [at + 0.78]: -0.2,
              [at + 1]: 0.1,
              [at + 1.3]: 0,
            },
          },
          ...each(3, (ring): Prop => {
            const from = at + 0.3 + 0.35 * ring
            return {
              tile: 'ring',
              path: { [from]: [side, -1.27], [from + 0.45]: [side, -1.4] },
              size: { [from]: 0.8, [from + 0.45]: 1.25 },
              fade: { [from]: 0, [from + 0.2]: 1, [from + 0.45]: 0 },
            }
          }),
        ]
      }),
      glimmer('bell.tip', 2.75, 1.1),
    ],
  },
} satisfies Acting
