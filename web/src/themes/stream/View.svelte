<script lang="ts">
  import type { Places } from '../../cast/actor.svelte'
  import type { HostId } from '../../cast/hosts'
  import { roomOf, thingsIn } from '../../cast/rooms'
  import type { Shot } from '../../cast/shots'
  import { appearance } from '../appearance.svelte'
  import { chosen } from '../hosted/chosen'
  import Figure from '../hosted/Figure.svelte'
  import { air } from './air.svelte'
  import Bubble from './Bubble.svelte'
  import TestCard from './TestCard.svelte'

  interface Props {
    shot: Shot
    /** Words to the right of the face, or below it. */
    beside?: boolean
    /** Whether hair and ears may stand out at the top. */
    tall?: boolean
  }

  let { shot, beside = false, tall = false }: Props = $props()

  /** How much higher the place of the host is, compared to the room */
  const RISE = 0.03

  const shape = $derived(beside ? 'strip' : 'room')
  const room = $derived(roomOf(chosen(), shape, appearance.mode === 'dark'))

  function things(id: HostId, aspect: number): Places {
    if (!tall) return thingsIn(id, shape, aspect)
    const all = Object.entries(thingsIn(id, shape, aspect * (1 + RISE)))
    return Object.fromEntries(all.map(([name, [x, y]]) => [name, [x, (y + RISE) / (1 + RISE)]]))
  }
</script>

<!-- The host in a room -->
<img src={room} alt="" />
<div class={['spot', { away: air.off }]} style:top={tall ? `${-100 * RISE}%` : undefined}>
  <Figure {shot} {things} />
</div>
{#if air.off}<TestCard {beside} />{/if}
<div class={['words', { beside }]}><Bubble from={beside ? 'left' : 'above'} /></div>

<style>
  /* On a layer of its own, or it would be drawn again with every frame of the host. */
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: var(--corners, 0);
    object-fit: cover;
    will-change: transform;
  }

  .spot {
    position: absolute;
    inset: 0;
    border-radius: var(--corners, 0);
    pointer-events: none;
  }

  .away {
    opacity: 0;
  }

  .words {
    position: absolute;
    right: 0.75rem;
    bottom: 0.7rem;
    left: 0.75rem;
    display: grid;
    pointer-events: none;
  }

  .beside {
    /* Leave room for a wave, giving it back down to the face on narrow strips. */
    --end: calc(100cqw - var(--margin, 0.7rem));
    --hand: clamp(94cqh, var(--end) - 7.75rem, 125cqh);

    top: 0;
    right: auto;
    bottom: 0;
    left: var(--hand);
    align-content: center;
    justify-items: start;
    width: min(63cqw, var(--end) - var(--hand));
    font-size: 0.9rem;
  }
</style>
