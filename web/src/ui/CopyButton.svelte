<script lang="ts">
  import { onDestroy } from 'svelte'
  import { text } from '../text'
  import Button from './Button.svelte'

  interface Props {
    label: string
    /** Called when pressed, so that the newest value is copied. */
    value: () => string | Promise<string>
    oncopied?: () => void
  }

  let { label, value, oncopied }: Props = $props()
  const type = 'text/plain'
  let result = $state('')

  let manual = $state('')
  let busy = $state(false)
  let timer: ReturnType<typeof setTimeout>
  onDestroy(() => clearTimeout(timer))

  async function copy() {
    if (busy) return
    clearTimeout(timer)
    busy = true
    manual = ''
    // Start the clipboard request within the gesture, even while the worker prepares the save.
    const source = Promise.resolve().then(value)
    const blob = source.then((copied) => new Blob([copied], { type }))
    try {
      await navigator.clipboard.write([new ClipboardItem({ [type]: blob })])
      result = text.copied
      oncopied?.()
    } catch {
      // A browser without ClipboardItem can reject before it even reads the promise.
      manual = await blob.then(
        (file) => file.text(),
        () => '',
      )
      result = text.copyFailed
    } finally {
      busy = false
    }
    timer = setTimeout(() => (result = ''), 2000)
  }
</script>

<Button onclick={copy}>{result || label}</Button>
<span class="visually-hidden" role="status">{result}</span>
{#if manual}
  <textarea
    readonly
    aria-label={label}
    rows="3"
    value={manual}
    onfocus={(event) => event.currentTarget.select()}></textarea>
{/if}

<style>
  textarea {
    width: 100%;
    min-width: 0;
    padding: 0.5rem;
    border: var(--line-width) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
    resize: vertical;
  }
</style>
