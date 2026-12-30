import type { Acting } from '../pkg/puppet'
import { comes, each, glimmer } from '../props'

export default {
  tempo: 1.07,
  energy: 1.04,
  side: 1,
  lids: -0.03,
  rest: 'peek',
  cues: {
    hello: 'wave',
    back: 'bounce',
    think: 'idea',
    win: 'bounce',
    boom: 'startle',
    buy: 'heart',
    poke: 'peek',
  },
  idles: [
    {
      lasts: 3.88,
      looks: {
        0: [0.71, -0.32],
        0.79: [0.57, -0.19],
        1.3: [0.47, -0.21, 0.93],
        1.7: [0.41, -0.21, 0.93],
        2.04: [0.57, -0.39],
        3: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'listen', weight: 0.94 },
        1.89: { face: 'wow', gesture: 'idea' },
        2.89: { face: 'smile' },
      },
      props: [glimmer('hat', 1.75, 1.1)],
    },
    {
      lasts: 3.29,
      looks: { 0: [-0.59, 0.38], 1.2: [0.37, 0.34], 1.65: [0, 0] },
      beats: {
        0: { face: 'serious', gesture: 'read' },
        1.54: { face: 'smile', gesture: 'wave', weight: 0.53 },
      },
    },
  ],
  win: {
    lasts: 3.79,
    looks: { 0.86: [0, 0], 1.19: [0.71, -0.41], 1.69: [0.67, -0.58], 2.43: [0, 0] },
    beats: { 1.03: { face: 'wow', gesture: 'idea' }, 2.07: { face: 'smile' } },
    props: [
      glimmer('hat', 0.87),
      ...each(4, (i) => {
        const at = 1.36 + 0.39 * i
        return {
          tile: 'ring',
          path: { [at]: [0.95, -1], [at + 1.1]: [0.95, -1] },
          size: { [at]: 1, [at + 1.1]: 2.3 },
          turn: { 0: -0.25 },
          fade: { [at]: 0, [at + 0.5]: 1, [at + 1.1]: 0 },
        }
      }),
      {
        tile: 'shell',
        path: {
          0.86: [0, 0, 'hat'],
          1.42: [0.95, -1.05],
          2: [0.95, -0.92],
          2.7: [0.95, -1.07],
          3.4: [0.95, -0.94],
          4.1: [0.95, -1.05],
        },
        size: comes(0.86, 1.42, 3.6, 4.1),
        turn: { 1.4: -0.15, 2: -0.42, 2.6: -0.15, 3.2: -0.42, 3.8: -0.2 },
      },
    ],
  },
} satisfies Acting
