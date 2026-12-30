import type { Acting } from '../pkg/puppet'
import { each, glimmer } from '../props'

export default {
  tempo: 1.12,
  energy: 1.03,
  side: 1,
  lids: 0.055,
  rest: 'arch',
  cues: {
    hello: 'flourish',
    back: 'wave',
    think: 'arch',
    win: 'toss',
    boom: 'protest',
    buy: 'cheer',
    poke: 'wink',
  },
  idles: [
    {
      lasts: 3.88,
      looks: { 0: [-0.59, -0.17], 0.92: [-0.41, -0.07], 1.29: [0, 0], 2.66: [0, 0] },
      beats: {
        0: { face: 'serious', gesture: 'arch' },
        1.21: { face: 'calm', gesture: 'peek', weight: 0.64 },
        2.45: { face: 'smile', gesture: 'glint' },
      },
      props: [glimmer('crown', 2.35)],
    },
    {
      lasts: 3.41,
      looks: { 0: [0.69, 0.15], 0.83: [0.53, 0.21], 1.35: [-0.46, 0.15], 2.67: [0, 0] },
      beats: {
        0: { face: 'calm', gesture: 'avert' },
        1.19: { face: 'pout', gesture: 'huff', weight: 0.59 },
        2.44: { face: 'smile' },
      },
    },
  ],
  win: {
    lasts: 4.06,
    looks: { 0.94: [0, 0], 1.38: [-0.41, -0.74], 2.14: [0.36, -0.65], 2.72: [0, 0] },
    beats: {
      1.05: { face: 'calm' },
      2.24: { face: 'smile', gesture: 'flourish' },
      3.11: { face: 'smile', gesture: 'glint' },
    },
    props: [
      glimmer('crown', 0.78, 1.5),
      ...each(7, (i) => {
        const side = i - 3
        const at = 0.75 + 0.15 * Math.abs(side)
        const [x, y] = [Math.sin(0.46 * side), -2.35 + 0.95 * (1 - Math.cos(0.46 * side))]
        return {
          tile: 'garnet',
          path: { [at]: [0, 0, 'crown'], [at + 0.65]: [x, y], [at + 2.75]: [x, y - 0.12] },
          size: { [at]: 0, [at + 0.65]: 1, [at + 2.1]: 1, [at + 2.75]: 0 },
          turn: { [at]: 0, [at + 0.65]: 0.3 * side },
        }
      }),
    ],
  },
} satisfies Acting
