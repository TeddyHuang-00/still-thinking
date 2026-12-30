import type { Acting } from '../pkg/puppet'
import { comet, glimmer } from '../props'

export default {
  tempo: 1.08,
  energy: 0.99,
  side: 1,
  lids: 0,
  both: { gesture: 'pump', delay: 0.09, up: 0.78 },
  rest: 'listen',
  cues: {
    hello: 'wink',
    back: 'wave',
    think: 'idea',
    win: 'pump',
    boom: 'startle',
    buy: 'perk',
    poke: 'duck',
  },
  idles: [
    {
      lasts: 3.78,
      looks: {
        0: [-0.63, 0.45],
        0.91: [-0.69, 0.36],
        1.17: [0.65, 0.39],
        2.12: [0.63, 0.25],
        2.36: [-0.55, 0.27],
        3.08: [0, 0],
      },
      beats: {
        0: { face: 'smile', gesture: 'peek' },
        1.11: { face: 'wow', gesture: 'listen' },
        2.25: { face: 'smile', gesture: 'sway', weight: 0.59 },
      },
      props: [glimmer('star', 1.15)],
    },
    {
      lasts: 3.33,
      looks: { 0: [-0.39, -0.45], 0.75: [0.35, -0.48], 1.54: [0, -0.63], 2.32: [0, 0] },
      beats: { 0: { face: 'calm', gesture: 'study' }, 1.52: { face: 'smile', gesture: 'idea' } },
    },
  ],
  win: {
    lasts: 3.98,
    looks: {
      0.89: [0, 0],
      1.33: [-0.68, -0.35],
      1.68: [0.62, -0.48],
      2.2: [0, -0.79],
      2.78: [0, 0],
    },
    beats: {
      1: { face: 'wow', gesture: 'sway', weight: 0.63 },
      2.31: { face: 'smile' },
      3.04: { face: 'smile', gesture: 'glint' },
    },
    props: [
      comet('ember', {
        0.8: [1, 0.2],
        1.3: [1, -0.7],
        1.9: [0.55, -1.75],
        2.4: [0, -1.85],
        3.2: [0, 0, 'star'],
      }),
      comet('frost', {
        0.8: [-1, 0.2],
        1.3: [-1, -0.7],
        1.9: [-0.55, -1.75],
        2.4: [0, -1.85],
        3.2: [0, 0, 'star'],
      }),
      glimmer('star', 3, 1.7),
    ],
  },
} satisfies Acting
