<script lang="ts">
  import type { Snippet } from 'svelte'
  import { engine } from '../engine/client.svelte'

  interface Props {
    heading: string
    /** For pictures side by side. */
    wide?: boolean
    onclose: () => void
    /** Receives a function that closes the dialog. */
    children: Snippet<[() => void]>
  }

  let { heading, wide = false, onclose, children }: Props = $props()

  const id = $props.id()
  let dialog: HTMLDialogElement | undefined

  $effect(() => {
    dialog?.showModal()
    engine.pause()
  })

  /** Does nothing if the dialog was closed in the meantime. */
  const close = () => dialog?.close()

  function onclick(event: MouseEvent) {
    // The dialog fills its own box with content, so only its backdrop hits this.
    if (event.target === dialog) close()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} class={{ wide }} {onclose} {onclick} aria-labelledby={id}>
  <div class="content">
    <h2 {id}>{heading}</h2>
    {@render children(close)}
  </div>
</dialog>

<style>
  dialog {
    width: min(32rem, 100vw - 2rem);
    max-height: calc(100dvh - 2rem);
    margin: auto;
    padding: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: var(--frame-width) solid var(--text);
    border-radius: var(--radius);
    background: var(--background);
    color: var(--text);
    opacity: 1;
    transition: opacity 160ms ease-out;

    @starting-style {
      opacity: 0;
    }
  }

  .wide {
    width: min(46rem, 100vw - 2rem);
  }

  dialog::backdrop {
    background: color-mix(in srgb, var(--text) 45%, transparent);
  }

  .content {
    display: grid;
    gap: 0.75rem;
    padding: 1.25rem;
  }

  h2 {
    font-size: 1.6rem;
  }
</style>
