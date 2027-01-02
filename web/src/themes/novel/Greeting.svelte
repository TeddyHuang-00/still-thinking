<script lang="ts">
  import { onMount } from 'svelte'
  import { actor } from '../../cast/actor.svelte'
  import { host } from '../../cast/host.svelte'
  import { CLOSE } from '../../cast/shots'
  import { roomOf } from '../../cast/rooms'
  import { text } from '../../text'
  import { appearance } from '../appearance.svelte'
  import { chosen, itsName } from '../hosted/chosen'
  import Figure from '../hosted/Figure.svelte'
  import { story } from './tale.svelte'

  onMount(() => {
    story.clear()
    host.tell('back')
  })
</script>

<div class="greeting">
  <div class="scene">
    <img src={roomOf(chosen(), 'strip', appearance.mode === 'dark')} alt="" />
    <Figure still shot={CLOSE} />
  </div>
  <p>
    <b>{itsName()}</b>
    {#if host.ready}
      <span>{actor.said}<i>{actor.line.slice(actor.said.length)}</i></span>
    {:else}
      <span>{text.loading}</span>
    {/if}
  </p>
</div>

<style>
  .greeting {
    --height: 9.5rem;

    position: relative;
    margin-block: 0.25rem 0.9rem;
  }

  .scene {
    position: relative;
    height: var(--height);
    box-shadow:
      0 0 0 1px var(--gold),
      0 0 0 4px var(--surface),
      0 0 0 5px var(--gold);
  }

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    will-change: transform;
  }

  /* Across the lower end of the picture, with room for three lines. */
  p {
    position: relative;
    display: grid;
    align-content: start;
    min-height: 7rem;
    margin: -1.4rem 0.6rem 0;
    padding: 0.7rem 1.1rem 0.85rem;
    border-image: var(--plate-small);
    font-weight: 600;
    line-height: 1.35;
  }

  /* Beside the face, whose place depends on the height. */
  @media (min-width: 34rem) {
    p {
      position: absolute;
      inset: 50% 0.8rem auto calc(0.98 * var(--height));
      min-height: 0;
      margin: 0;
      translate: 0 -50%;
    }
  }

  b {
    color: var(--gold-ink);
    font: 700 1.1rem/1.2 var(--font-display);
  }

  i {
    visibility: hidden;
  }
</style>
