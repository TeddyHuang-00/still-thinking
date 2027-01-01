<script lang="ts">
  import { WHOLE } from '../../cast/shots'
  import { host } from '../../cast/host.svelte'
  import { engine } from '../../engine/client.svelte'
  import type { Stock } from '../../engine/protocol'
  import { text } from '../../text'
  import { tale } from '../../text/tale'
  import { dismissal } from '../../ui/dismiss'
  import StockBar from '../../ui/StockBar.svelte'
  import { itsName } from '../hosted/chosen'
  import Figure from '../hosted/Figure.svelte'
  import Says from './Says.svelte'
  import Scenery from './Scenery.svelte'
  import { story } from './tale.svelte'

  /** Nothing but the picture, while the game goes on by itself. */
  let { known }: { known: (keyof Stock)[] } = $props()

  let dialog: HTMLDialogElement
  const { close, oncancel, end } = dismissal(
    () => dialog,
    () => (story.bare = false),
  )
  $effect(() => dialog.showModal())
</script>

<dialog bind:this={dialog} class="theatre" aria-label={itsName()} onclose={end} {oncancel}>
  <Scenery />
  <div class="figure"><Figure still shot={WHOLE} /></div>
  <button
    type="button"
    class="poke"
    aria-label="{tale.poke}: {itsName()}"
    onclick={() => host.hear({ moment: 'poke' })}
  ></button>
  <div class="top">
    <div class="stock sheet">
      <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
    </div>
    <button
      type="button"
      class="close"
      aria-label={text.menu.close}
      title={text.menu.close}
      onclick={close}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19" /></svg>
    </button>
  </div>
  <div class="box"><Says bare /></div>
</dialog>

<style>
  dialog {
    width: 100vw;
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 0;
    overflow: hidden;
    color: var(--text);
    transition: opacity 260ms ease-out;

    @starting-style {
      opacity: 0;
    }
  }

  .figure {
    position: absolute;
    inset: 4rem 0 0;
  }

  .poke {
    position: absolute;
    inset: 18% calc(50% - min(16rem, 38%)) 25%;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .top {
    position: absolute;
    inset: calc(0.8rem + env(safe-area-inset-top, 0px)) 0.8rem auto;
    display: grid;
    grid-template-columns: 1fr minmax(0, 60rem) 1fr;
    align-items: start;
    gap: 0.6rem;
    pointer-events: none;
  }

  .stock {
    grid-column: 2;
    padding: 0.55rem 1.5rem;
  }

  .close {
    display: grid;
    justify-self: end;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    border-image: var(--plate-small);
    background: none;
    color: var(--text);
    cursor: pointer;
    pointer-events: auto;
    touch-action: manipulation;
  }

  .close svg {
    width: 1rem;
    height: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 2.4;
  }

  .box {
    position: absolute;
    right: 0;
    bottom: calc(1.2rem + env(safe-area-inset-bottom, 0px));
    left: 0;
    width: min(56rem, 100% - 1.4rem);
    margin-inline: auto;
  }

  .box > :global(.says) {
    min-height: 7.6rem;
  }

  @media (max-width: 47.99rem) {
    /* The amounts need all of the width. */
    .top {
      grid-template-columns: minmax(0, 1fr);
    }

    .stock {
      grid-column: 1;
      padding: 0.6rem 0.8rem;
    }

    .figure {
      top: 6rem;
      bottom: 5rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    dialog {
      transition: none;
    }
  }
</style>
