import type { Acting, Prop, Stop } from '../pkg/puppet'
import { each } from '../props'

export default {
  tempo: 1.17,
  energy: 1.06,
  side: -1,
  lids: -0.02,
  rest: 'peek',
  cues: {
    hello: 'wave',
    back: 'flourish',
    think: 'hint',
    win: 'cheer',
    boom: 'huff',
    buy: 'bounce',
    poke: 'wink',
  },
  idles: [
    {
      lasts: 3.67,
      looks: {
        0: [-0.45, 0.51],
        0.76: [-0.54, 0.44],
        1.03: [-0.6, 0.14],
        1.57: [-0.62, 0.11],
        1.9: [-0.64, -0.23],
        2.81: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'peek' },
        0.95: { face: 'wow', gesture: 'perk' },
        1.86: { face: 'smile', gesture: 'bounce', weight: 0.68 },
        2.8: { face: 'smile', gesture: 'glint' },
      },
      props: [
        {
          tile: 'stem',
          peeks: true,
          path: { 0: [-0.92, 1.85] },
          size: { 0: 1 },
          part: { 0.28: 0, 1.22: 0.55, 1.53: 0.55, 2.04: 1 },
          wave: { by: 0.02, rate: 0.5, count: 0.5 },
        },
        { tile: 'seed', path: { 0: [-0.92, 1.85] }, size: { 0: 0, 0.45: 1 } },
        ...[0.75, 1.25].map((y, i): Prop => {
          const at = 1.35 - 0.6 * i
          return {
            tile: 'leaves',
            path: { 0: [-0.92 + 0.03 * i, y] },
            size: { [at]: 0, [at + 0.3]: 1 },
            turn: { [at]: 0.4, [at + 0.5]: -0.1, [at + 1.3]: 0.12 },
          }
        }),
        {
          tile: 'blossom',
          path: { 0: [-0.92, -0.28] },
          size: { 1.7: 0, 2.25: 1.15 },
          turn: { 1.7: -1.2, 2.25: 0, 3: 0.12 },
        },
        {
          tile: 'glimmer',
          path: { 2.1: [-0.85, -0.55], 2.8: [-0.85, -0.55] },
          size: { 2.1: 0, 2.35: 0.8, 2.8: 0 },
        },
      ],
    },
    {
      lasts: 3.23,
      looks: {
        0: [-0.46, 0.34],
        0.68: [-0.21, 0.38],
        1.22: [0.23, 0.36],
        1.76: [0.53, 0.33],
        2.48: [0, 0],
      },
      beats: {
        0: { face: 'serious', gesture: 'hint' },
        1.73: { face: 'wow', gesture: 'perk' },
        2.35: { face: 'smile' },
      },
    },
  ],
  win: {
    lasts: 3.95,
    looks: {
      0.78: [0, 0],
      1.13: [-0.77, 0.35],
      1.74: [0.02, 0.62],
      2.34: [0.76, 0.39],
      2.98: [0, 0],
    },
    beats: {
      0.95: { face: 'wow' },
      2.21: { face: 'smile' },
      2.88: { face: 'laugh', gesture: 'perk', weight: 0.79 },
    },
    props: [
      {
        tile: 'vine',
        path: { 0: [0, 1.62] },
        size: { 0: 1.18 },
        part: { 0.87: 0, 2.47: 1 },
        wave: { by: 0.06, rate: 0.5, count: 1 },
      },
      ...each(7, (i): Prop => {
        const u = i / 6
        const at = 0.95 + 0.21 * i
        return {
          tile: i % 3 === 1 ? 'orange' : 'blossom',
          path: { 0: [1.84 * u - 0.92, 1.72 - 0.55 * Math.sin(Math.PI * u)] },
          size: { [at]: 0, [at + 0.45]: 0.78 + 0.1 * (i % 2) },
          turn: { [at]: i - 1.2, [at + 0.45]: i, [at + 1.4]: i + 0.15 },
        }
      }),
      ...each(7, (i): Prop => {
        const [u, at] = [i / 6, 1.2 + 0.21 * i]
        const spot: Stop = [1.84 * u - 0.83, 1.45 - 0.55 * Math.sin(Math.PI * u)]
        return {
          tile: 'glimmer',
          path: { [at]: spot, [at + 0.7]: spot },
          size: { [at]: 0, [at + 0.22]: 0.55, [at + 0.7]: 0 },
        }
      }),
    ],
  },
} satisfies Acting
