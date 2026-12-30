<script lang="ts">
  import type { Snippet } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Button from './Button.svelte'

  interface Props {
    heading: string
    /** For pictures side by side, or for a whole page. */
    size?: 'usual' | 'wide' | 'page'
    onclose: () => void
    /** Keeps the heading in view, with a way out. */
    long?: boolean
    /** Keeps its height, whatever is in it. */
    steady?: boolean
    /** Lets more of the page be seen, because it is the page that changes. */
    clear?: boolean
    /** Beside the heading of something long. */
    top?: Snippet
    /** Receives a function that closes the dialog. */
    children: Snippet<[() => void]>
  }

  let {
    heading,
    size = 'usual',
    onclose,
    long = false,
    steady = false,
    clear = false,
    top,
    children,
  }: Props = $props()

  const id = $props.id()
  let dialog: HTMLDialogElement | undefined

  $effect(() => {
    const before = document.activeElement
    dialog?.showModal()
    // A list that scrolls comes before the buttons, but nobody came for the list.
    if (!document.activeElement?.matches('button, a, input, textarea')) {
      dialog?.querySelector<HTMLElement>('button:enabled, a')?.focus()
    }
    // It scrolls to what gets the focus, which may be the way out at the end.
    if (dialog) dialog.scrollTop = 0
    engine.pause()
    // Firefox loses the focus now and then if it is closed very soon.
    return () => {
      if (document.activeElement === document.body && before instanceof HTMLElement) {
        before.focus({ preventScroll: true })
      }
    }
  })

  let over = false

  function end() {
    if (over) return
    over = true
    onclose()
  }

  /**
   * Does nothing if the dialog was closed in the meantime. The browser tells of it a
   * little later, when the player may already have opened another one.
   */
  function close() {
    dialog?.close()
    end()
  }

  function onclick(event: MouseEvent) {
    // The dialog fills its own box with content, so only its backdrop hits this.
    if (event.target === dialog) close()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class={[size, { steady, clear }]}
  onclose={end}
  {onclick}
  aria-labelledby={id}
>
  <div class="content">
    {#if long}
      <header>
        <h2 {id}>{heading}</h2>
        <div class="top">{@render top?.()}</div>
        <Button onclick={close}>{text.menu.close}</Button>
      </header>
    {:else}
      <h2 {id}>{heading}</h2>
    {/if}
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
    border: var(--frame-width) solid var(--outline);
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

  .page {
    width: min(64rem, 100vw - 2rem);
    min-height: min(44rem, 100dvh - 2rem);
  }

  .steady {
    height: min(42rem, 100dvh - 2rem);
  }

  /* A phone has no room to spare around a page. */
  @media (max-width: 40rem) {
    .page {
      width: 100vw;
      max-width: none;
      height: 100dvh;
      max-height: none;
      border-width: 0;
    }
  }

  dialog::backdrop {
    background: color-mix(in srgb, var(--veil) 55%, transparent);
    transition: background-color 200ms ease;
  }

  .clear::backdrop {
    background: color-mix(in srgb, var(--veil) 25%, transparent);
  }

  /* Somebody holds a slider that changes the page, so only the slider stays. */
  :global(:root[data-trying]) dialog :global(*) {
    transition: opacity 160ms ease;
  }

  :global(:root[data-trying='yes']) dialog {
    border-color: transparent;
    background: none;
    box-shadow: none;
  }

  :global(:root[data-trying='yes']) dialog::before,
  :global(:root[data-trying='yes'])
    dialog
    :global(:not(:has([data-tried]), [data-tried], [data-tried] *)) {
    opacity: 0;
  }

  :global(:root[data-trying='yes']) dialog::backdrop {
    background: transparent;
  }

  .content {
    display: grid;
    gap: 0.75rem;
    padding: 1.25rem;
  }

  /* No line for a question mark alone */
  h2 {
    font-size: 1.6rem;
    text-wrap: balance;
  }

  header {
    position: sticky;
    z-index: 1;
    top: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 1.5rem;
    margin: -1.25rem -1.25rem 0;
    padding: 0.75rem 1.25rem;
    border-bottom: var(--line-width) solid var(--line);
    background: var(--background);
  }

  .top {
    min-width: 0;
    margin-right: auto;
  }

  @media (max-width: 30rem) {
    header {
      justify-content: space-between;
      padding-bottom: 0.4rem;
    }

    /* A long heading makes room for the way out. */
    header h2 {
      flex: 1;
    }

    .top {
      order: 1;
      flex-basis: 100%;
    }
  }
</style>
