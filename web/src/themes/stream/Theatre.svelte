<script lang="ts">
  import { WHOLE } from '../../cast/shots'
  import { host } from '../../cast/host.svelte'
  import { engine } from '../../engine/client.svelte'
  import type { Stock } from '../../engine/protocol'
  import { text } from '../../text'
  import { studio } from '../../text/studio'
  import type { PageId } from '../../engine/games'
  import { dismissal } from '../../ui/dismiss'
  import StockBar from '../../ui/StockBar.svelte'
  import { itsName } from '../hosted/chosen'
  import Chat from './Chat.svelte'
  import OnAir from './OnAir.svelte'
  import View from './View.svelte'
  import Window from './Window.svelte'
  import { zoom } from './zoom.svelte'

  /** The whole host, as large as the screen allows, while the game goes on by itself. */
  let { page, known }: { page: PageId; known: (keyof Stock)[] } = $props()

  let dialog: HTMLDialogElement
  const { close, oncancel, end } = dismissal(
    () => dialog,
    () => (zoom.on = false),
  )
  $effect(() => dialog.showModal())
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class="theatre"
  aria-label={itsName()}
  onclose={end}
  {oncancel}
  onclick={(event) => event.target === dialog && close()}
>
  <div class="all">
    <div class="stock">
      <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
    </div>
    <Window kind="screen">
      {#snippet bar()}<OnAir />{/snippet}
      {#snippet more()}
        <button
          type="button"
          class="close"
          aria-label={text.menu.close}
          title={text.menu.close}
          onclick={close}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19" /></svg>
        </button>
      {/snippet}
      <div class="view">
        <View shot={WHOLE} />
        <button
          type="button"
          class="poke"
          aria-label="{studio.poke}: {itsName()}"
          onclick={() => host.hear({ moment: 'poke' })}
        ></button>
      </div>
    </Window>
    <Chat {page} />
  </div>
</dialog>

<style>
  dialog {
    width: 100vw;
    color: var(--text);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 0;
    overflow: hidden;
    transition:
      opacity 200ms ease-out,
      scale 260ms cubic-bezier(0.23, 1, 0.32, 1);

    @starting-style {
      opacity: 0;
      scale: 0.96;
    }
  }

  /* The host is as wide as the drawing allows, and the chat has what is left. */
  .all {
    display: grid;
    grid-template:
      'stock stock' auto
      'screen chat' minmax(0, 1fr) / minmax(0, 88dvh) minmax(18rem, 24rem);
    justify-content: center;
    gap: 1rem;
    height: 100%;
    padding: 1rem max(1rem, env(safe-area-inset-right, 0px)) 1.4rem
      max(1rem, env(safe-area-inset-left, 0px));
  }

  .stock {
    grid-area: stock;
    min-width: 0;
  }

  .view {
    --corners: 0 0 var(--round) var(--round);

    position: relative;
    min-height: 0;
    font-size: 1.15rem;
  }

  .poke {
    position: absolute;
    inset: 0 12% 20%;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
  }

  .close {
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

  .close::after {
    position: absolute;
    inset: -0.55rem;
    content: '';
  }

  .close svg {
    width: 1rem;
    height: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 3;
  }

  @media (max-width: 47.99rem) and (orientation: portrait) {
    .all {
      grid-template:
        'stock' auto
        'screen' minmax(0, 1.9fr)
        'chat' minmax(12.5rem, 1fr) / minmax(0, 1fr);
      gap: 0.8rem;
      padding: calc(0.6rem + env(safe-area-inset-top, 0px)) 0.7rem
        calc(0.95rem + env(safe-area-inset-bottom, 0px));
    }

    .view {
      font-size: 1rem;
    }
  }

  @media (max-height: 30rem) and (orientation: landscape) {
    .all {
      grid-template: 'screen chat' minmax(0, 1fr) / minmax(0, 1.2fr) minmax(15rem, 1fr);
      gap: 0.7rem;
      padding-block: 0.6rem 0.9rem;
    }

    .stock {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    dialog {
      transition-property: opacity;
    }
  }
</style>
