<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { BUST, CLOSE, LOW } from '../../cast/shots'
  import { host } from '../../cast/host.svelte'
  import { studio } from '../../text/studio'
  import { itsName } from '../hosted/chosen'
  import OnAir from './OnAir.svelte'
  import View from './View.svelte'
  import Window from './Window.svelte'
  import { zoom } from './zoom.svelte'

  /** Whether there is only room for a strip, with the words beside the face. */
  let { strip = false }: { strip?: boolean } = $props()

  const low = new MediaQuery('max-height: 50rem')
  const shot = $derived(strip ? CLOSE : low.current ? LOW : BUST)
</script>

{#snippet larger()}
  <button
    type="button"
    class="zoom"
    aria-label={studio.zoom}
    title={studio.zoom}
    onclick={() => (zoom.on = true)}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
    </svg>
  </button>
{/snippet}

{#snippet inside()}
  <div class={['view', { strip }]}>
    <View {shot} beside={strip} tall={!strip} />
    <button
      type="button"
      class="poke"
      aria-label="{studio.poke}: {itsName()}"
      onclick={() => host.hear({ moment: 'poke' })}
    ></button>
    {#if strip}{@render larger()}{/if}
  </div>
{/snippet}

{#if strip}
  <div class="sheet camera">{@render inside()}</div>
{:else}
  <Window kind="camera" more={larger}>
    {#snippet bar()}<OnAir />{/snippet}
    {@render inside()}
  </Window>
{/if}

<style>
  .camera {
    display: grid;
    min-width: 0;
  }

  .view {
    --corners: 0 0 var(--round) var(--round);

    position: relative;
    min-height: 0;
    font-size: 0.94rem;
    container-type: size;
  }

  @media (max-height: 50rem) {
    .view:not(.strip) {
      font-size: 0.86rem;
    }
  }

  .strip {
    --corners: var(--round);
    /* The words end before the button. */
    --margin: 2.65rem;
  }

  .poke {
    position: absolute;
    inset: 0 18%;
    padding: 0;
    border: 0;
    border-radius: 1rem;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
  }

  .strip .poke {
    inset: 0 auto 0 0;
    width: 45%;
  }

  .zoom {
    position: relative;
    display: grid;
    place-items: center;
    width: 1.7rem;
    height: 1.7rem;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: var(--surface);
    box-shadow: 0 0 0 2px var(--stroke);
    color: var(--text);
    cursor: pointer;
    touch-action: manipulation;
  }

  .strip .zoom {
    position: absolute;
    right: 0.5rem;
    bottom: 0.5rem;
  }

  /* A little beyond the edge, for thumbs. */
  .zoom::after {
    position: absolute;
    inset: -0.55rem;
    content: '';
  }

  .zoom svg {
    width: 1.05rem;
    height: 1.05rem;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2.4;
  }
</style>
