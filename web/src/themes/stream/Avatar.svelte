<script lang="ts">
  import type { Face } from '../../cast/pkg/puppet'
  import { games } from '../../engine/games'
  import type { Rank } from '../../text/en/studio'
  import { PLAYER } from './audience.svelte'
  import Portrait from './Portrait.svelte'
  import { badges, waiting } from './badges'

  /**
   * Whoever has written something. They all look like the host, but each one has a frame of
   * their own, and some look the other way. Only two have no such face.
   */
  let { who, rank, face }: { who: number; rank?: Rank; face: Face } = $props()

  const sign = $derived(who === PLAYER ? waiting : rank === 'bot' ? badges.bot : undefined)
</script>

{#if sign}
  <svg class={['sign', { player: who === PLAYER }]} viewBox="-5 -5 34 34" aria-hidden="true">
    <path d={sign} />
  </svg>
{:else}
  <span
    class={{ turned: (who >> 1) % 2 }}
    style:--accent="var(--{games[who % games.length]}-accent)"
  >
    <Portrait {face} />
  </span>
{/if}

<style>
  span,
  .sign {
    flex: none;
    margin: 2px;
  }

  span {
    --size: 1.7rem;
    --face-ring: 0 0 0 2px var(--accent), 0 0 0 4px var(--stroke);
  }

  .turned {
    scale: -1 1;
  }

  .sign {
    width: 1.7rem;
    height: 1.7rem;
    border-radius: 50%;
    background: var(--host-sky);
    box-shadow:
      0 0 0 2px var(--host-sky),
      0 0 0 4px var(--stroke);
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .player {
    background: var(--host);
    box-shadow:
      0 0 0 2px var(--host),
      0 0 0 4px var(--stroke);
    color: var(--on-host);
    fill: currentColor;
    stroke: none;
  }
</style>
