<script lang="ts">
  import { games } from '../../engine/games'
  import { studio } from '../../text/studio'
  import type { Rank } from '../../text/en/studio'
  import { HELPER, nameOf, PLAYER } from './audience.svelte'
  import { badges } from './badges'

  /** Whoever has written something, and what they are here. A bot looks like one anyway. */
  let { who, rank }: { who: number; rank?: Rank } = $props()

  const name = $derived(who === PLAYER ? studio.you : who === HELPER ? studio.helper : nameOf(who))
</script>

<b
  class={rank}
  style:--accent={who === PLAYER
    ? 'color-mix(in srgb, var(--host) 72%, var(--text))'
    : `var(--${games[who % games.length]}-accent)`}
>
  {#if rank && rank !== 'bot'}
    <svg viewBox="0 0 24 24" role="img" aria-label={studio.ranks[rank]}>
      <title>{studio.ranks[rank]}</title>
      <path d={badges[rank]} />
    </svg>
  {/if}{name}
</b>

<style>
  b {
    margin-right: 0.2rem;
    color: var(--accent);
    font-weight: 800;
  }

  svg {
    width: 1.05em;
    height: 1.05em;
    margin-right: 0.25em;
    vertical-align: -0.17em;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .mod svg,
  .member svg {
    fill: currentColor;
  }
</style>
