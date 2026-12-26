<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Button from './Button.svelte'
  import CopyButton from './CopyButton.svelte'

  let { onclose }: { onclose: () => void } = $props()

  const words = text.save
  let dialog: HTMLDialogElement
  let pasted = $state('')
  let error = $state<string>()
  let confirming = $state(false)

  $effect(() => dialog.showModal())

  async function load() {
    error = await engine.importSave(pasted)
    if (error === undefined) dialog.close()
  }

  function startOver() {
    engine.startOver()
    dialog.close()
  }

  function onclick(event: MouseEvent) {
    // The dialog fills its own box with content, so only its backdrop hits this.
    if (event.target === dialog) dialog.close()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} {onclose} {onclick} aria-labelledby="save-heading">
  <div class="content">
    <h2 id="save-heading">{words.heading}</h2>
    <p>{words.about}</p>
    <CopyButton label={words.copy} value={() => engine.exportSave()} />

    <label for="pasted-save">{words.paste}</label>
    <textarea
      id="pasted-save"
      rows="3"
      spellcheck="false"
      autocapitalize="none"
      aria-describedby="save-error"
      bind:value={pasted}
      oninput={() => (error = undefined)}></textarea>
    <p id="save-error" class="error" role="alert">
      {error === undefined ? '' : words.refused(error)}
    </p>
    <Button onclick={load} disabled={pasted.trim() === ''}>{words.load}</Button>

    <div class="end">
      {#if confirming}
        <Button onclick={startOver}>{words.confirm}</Button>
      {:else}
        <Button onclick={() => (confirming = true)}>{words.startOver}</Button>
      {/if}
      <Button solid onclick={() => dialog.close()}>{words.close}</Button>
    </div>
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

  label {
    margin-top: 0.75rem;
    font-weight: 600;
  }

  textarea {
    width: 100%;
    padding: 0.5rem 0.65rem;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: var(--radius);
    background: var(--surface);
    resize: vertical;
  }

  .error {
    color: var(--danger);
    font-weight: 600;
  }

  .error:empty {
    display: none;
  }

  .end {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem;
    margin-top: 0.75rem;
    padding-top: 1rem;
    border-top: var(--line-width) solid var(--line);
  }
</style>
