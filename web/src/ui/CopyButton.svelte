<script lang="ts">
  import { text } from '../text'
  import Button from './Button.svelte'

  interface Props {
    label: string
    /** Called when pressed, so that the newest value is copied. */
    value: () => string | Promise<string>
  }

  let { label, value }: Props = $props()
  const type = 'text/plain'
  let result = $state('')

  async function copy() {
    try {
      // Safari only allows copying that starts at once, so hand over a promise
      // instead of waiting for the value.
      const blob = Promise.resolve(value()).then((copied) => new Blob([copied], { type }))
      await navigator.clipboard.write([new ClipboardItem({ [type]: blob })])
      result = text.copied
    } catch {
      result = text.copyFailed
    }
    setTimeout(() => (result = ''), 2000)
  }
</script>

<Button onclick={copy}>{result || label}</Button>
<span class="visually-hidden" role="status">{result}</span>
