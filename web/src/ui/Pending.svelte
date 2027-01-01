<script lang="ts">
  import { onMount } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'

  let { onclose }: { onclose?: () => void } = $props()
  let slow = $state(false)

  onMount(() => {
    if (onclose) engine.pause()
    const timer = setTimeout(() => (slow = true), 450)
    return () => clearTimeout(timer)
  })
</script>

<svelte:window
  onkeydown={(event) => {
    if (!slow && event.key === 'Escape') onclose?.()
  }}
/>

{#if slow}
  {#if onclose}
    <Dialog heading={text.loading} {onclose}>
      {#snippet children(close)}<Button onclick={close}>{text.menu.close}</Button>{/snippet}
    </Dialog>
  {:else}
    <p role="status">{text.loading}</p>
  {/if}
{/if}
