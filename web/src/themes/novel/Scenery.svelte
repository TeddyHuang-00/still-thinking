<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { roomOf } from '../../cast/rooms'
  import { appearance } from '../appearance.svelte'
  import { chosen } from '../hosted/chosen'

  /** How far the room follows the pointer to each side, in pixels. */
  const DEPTH = 9

  let x = $state(0)

  function follow({ pointerType, clientX }: PointerEvent) {
    if (pointerType === 'touch' || prefersReducedMotion.current) return
    x = Math.round((0.5 - clientX / innerWidth) * 2 * DEPTH)
  }
</script>

<svelte:window onpointermove={follow} />

<!-- The room of the host, behind everything -->
<img src={roomOf(chosen(), 'page', appearance.mode === 'dark')} alt="" style:translate="{x}px 0" />

<style>
  /* On a layer of its own, or it would be drawn again with every frame of the host. */
  img {
    position: fixed;
    inset: 0 -10px;
    width: calc(100% + 20px);
    /* Bars of a phone's browser that come and go must not make it jump. */
    height: 100lvh;
    max-width: none;
    object-fit: cover;
    object-position: 27% 50%;
    pointer-events: none;
    transition: translate 700ms cubic-bezier(0.23, 1, 0.32, 1);
    will-change: transform;
  }
</style>
