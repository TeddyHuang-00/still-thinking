<script lang="ts">
  import { untrack } from 'svelte'
  import type { MergeDesk } from '../../engine/protocol'
  import { appearance } from '../../themes/appearance.svelte'
  import { crumble } from '../../ui/motion'
  import { WILD } from './tile'

  interface Props {
    tile: MergeDesk['board']['tiles'][number]
    /** Whether another tile has swallowed it. */
    gone: boolean
    side: number
    /** The highest tile ever made. */
    best: number
    /** How many steps higher tiles start. Buying one lifts the whole board. */
    seeds: number
  }

  let { tile, gone, side, best, seeds }: Props = $props()

  /** Records below 64 come too easily to be proud of. */
  const PROUD = 6

  const Skin = $derived(appearance.theme!.skins.mergeTile)
  const x = $derived(tile.cell % side)
  const y = $derived(Math.floor(tile.cell / side))

  /** What the last merge was like. Counted, so that every one shows. */
  let growth = $state.raw({ count: 0, record: false, wait: 0 })
  let last = untrack(() => ({ power: tile.power, best, seeds }))
  $effect.pre(() => {
    const now = { power: tile.power, best, seeds }
    untrack(() => {
      if (now.power > last.power) {
        growth = {
          count: growth.count + 1,
          record: now.power === best && best > last.best && best >= PROUD,
          wait: now.seeds > last.seeds ? (x + y) * 40 : 0,
        }
      }
      last = now
    })
  })
</script>

<span
  class={['tile', { gone, record: growth.record }]}
  style:--x={x}
  style:--y={y}
  aria-hidden="true"
  out:crumble={{ hidden: gone }}
>
  {#key growth.count}
    <span class={['face', { grown: growth.count > 0 }]} style:--wait="{growth.wait}ms">
      <Skin power={tile.power === WILD ? undefined : tile.power} />
    </span>
  {/key}
</span>

<style>
  .tile {
    position: absolute;
    top: var(--gap);
    left: var(--gap);
    width: var(--cell);
    height: var(--cell);
    translate: calc(var(--x) * (var(--cell) + var(--gap)))
      calc(var(--y) * (var(--cell) + var(--gap)));
    transition:
      translate 100ms cubic-bezier(0.23, 1, 0.32, 1),
      scale 120ms cubic-bezier(0.23, 1, 0.32, 1) 60ms,
      opacity 80ms ease-out 60ms;

    /* New tiles appear once the others have moved. */
    @starting-style {
      opacity: 0;
      scale: 0.8;
    }
  }

  .gone {
    z-index: -1;
    opacity: 0;
  }

  .face {
    position: absolute;
    inset: 0;
  }

  /* Swells a little as the other tile arrives, but stays within the gap. */
  .grown {
    animation: swell 170ms cubic-bezier(0.23, 1, 0.32, 1) calc(50ms + var(--wait));
  }

  /* The ring of a record goes over the other tiles. */
  .record:not(.gone) {
    z-index: 1;
  }

  .record .face::after {
    position: absolute;
    inset: 0;
    border: 3px solid var(--accent);
    border-radius: var(--radius);
    animation: ring 650ms cubic-bezier(0.23, 1, 0.32, 1) 90ms both;
    content: '';
  }

  @keyframes swell {
    45% {
      scale: 1.08;
    }
  }

  @keyframes ring {
    to {
      opacity: 0;
      scale: 1.45;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tile {
      transition: opacity 80ms ease-out;
    }

    .grown {
      animation: none;
    }

    .record .face::after {
      display: none;
    }
  }
</style>
