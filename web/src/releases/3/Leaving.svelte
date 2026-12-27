<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'

  const skin = $derived(appearance.theme!.skins.arrow)
  /** Each arrow is freed by the one before. */
  const arrows = [
    { tail: 'M4.5 3.5V0.5', at: [4.5, 0.5], turned: 0, away: [0, -8] },
    { tail: 'M0.5 1.5H3.5', at: [3.5, 1.5], turned: 90, away: [9, 0] },
    { tail: 'M2.5 3.5V2.5', at: [2.5, 2.5], turned: 0, away: [0, -9] },
  ]
</script>

<!-- One arrow after the other leaves, and then they are all back. -->
<svg viewBox="-3.5 -2 13 8" aria-hidden="true">
  <path
    class="dots"
    d={[-2, -1, 0, 1, 2, 3, 4, 5].map((row) => `M-3.5 ${row + 0.5}h14`).join('')}
  />
  {#each arrows as { tail, at: [x, y], turned, away }, at (at)}
    <g style:--at={at} style:--x="{away[0]}px" style:--y="{away[1]}px">
      <path
        class="tail"
        d={tail}
        stroke-width={skin.width}
        stroke-linecap={skin.corners === 'round' ? 'round' : 'butt'}
      />
      <path d={skin.head} transform="translate({x} {y}) rotate({turned})" />
    </g>
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--surface);
  }

  g {
    fill: var(--arrows-accent);
    animation: leave 5s calc(var(--at) * 0.5s) cubic-bezier(0.5, 0, 0.75, 0) infinite;
  }

  .dots {
    fill: none;
    stroke: var(--line);
    stroke-width: 0.12;
    stroke-linecap: round;
    stroke-dasharray: 0 1;
  }

  .tail {
    fill: none;
    stroke: var(--arrows-accent);
  }

  @keyframes leave {
    0%,
    15% {
      opacity: 1;
      translate: 0 0;
    }

    32%,
    56% {
      opacity: 1;
      translate: var(--x) var(--y);
    }

    57% {
      opacity: 0;
      translate: 0 0;
    }

    64%,
    100% {
      opacity: 1;
      translate: 0 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    g {
      animation: none;
    }
  }
</style>
