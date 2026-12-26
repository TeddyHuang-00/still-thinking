<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Button from './Button.svelte'
  import CopyButton from './CopyButton.svelte'
  import Dialog from './Dialog.svelte'

  let { onclose }: { onclose: () => void } = $props()

  const words = text.save
  let pasted = $state('')
  let error = $state<string>()
  let confirming = $state(false)

  async function load(close: () => void) {
    error = await engine.importSave(pasted)
    if (error === undefined) close()
  }

  function startOver(close: () => void) {
    engine.startOver()
    close()
  }
</script>

<Dialog heading={words.heading} {onclose}>
  {#snippet children(close)}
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
    <Button onclick={() => load(close)} disabled={pasted.trim() === ''}>{words.load}</Button>

    <div class="end">
      {#if confirming}
        <Button onclick={() => startOver(close)}>{words.confirm}</Button>
      {:else}
        <Button onclick={() => (confirming = true)}>{words.startOver}</Button>
      {/if}
      <Button solid onclick={close}>{words.close}</Button>
    </div>
  {/snippet}
</Dialog>

<style>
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
