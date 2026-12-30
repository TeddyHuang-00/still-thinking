<script lang="ts">
  import { actor, type Place } from '../../cast/actor.svelte'
  import type { Shot } from '../../cast/shots'

  /** The host, as large as its place. */
  let { shot, ...rest }: Omit<Place, 'shot'> & { shot: Shot } = $props()
</script>

<div {@attach actor.at({ shot: () => shot, ...rest })}></div>

<style>
  div {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    overflow: hidden;
    pointer-events: none;
  }

  div :global(:is(.actor, .album)) {
    position: absolute;
    inset: 0;
  }

  /* Adds up the colours of pictures that fade into each other. */
  div :global(.album) {
    isolation: isolate;
  }

  div :global(.album canvas + canvas) {
    mix-blend-mode: plus-lighter;
  }

  /* It has as many pixels as it needs, and is as large as its place. */
  div :global(:is(canvas, img)) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  div :global(img) {
    object-fit: contain;
    object-position: bottom;
  }
</style>
