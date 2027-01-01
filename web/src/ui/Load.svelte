<script lang="ts" generics="T">
  import type { Snippet } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { restart } from '../renew'
  import { text } from '../text'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'
  import Notice from './Notice.svelte'
  import Pending from './Pending.svelte'

  let {
    load,
    children,
    onclose,
    placeholder,
  }: {
    load: () => Promise<T>
    children: Snippet<[T]>
    /** A window can also be dismissed while the download is pending. */
    onclose?: () => void
    placeholder?: Snippet
  } = $props()

  let attempt = $state(0)
</script>

{#snippet actions()}
  <Button solid onclick={() => attempt++}>{text.missing.retry}</Button>
  {#if engine.saving}<Button onclick={restart}>{text.missing.action}</Button>{/if}
{/snippet}

{#key attempt}
  {#await load()}
    {#if placeholder}
      {@render placeholder()}
    {:else}
      <Pending {onclose} />
    {/if}
  {:then value}
    {@render children(value)}
  {:catch}
    {#if onclose}
      <Dialog heading={text.missing.heading} {onclose} long>
        <p role="alert">{text.missing.body}</p>
        <div class="ways">{@render actions()}</div>
      </Dialog>
    {:else}
      <Notice heading={text.missing.heading} body={text.missing.body} {actions} />
    {/if}
  {/await}
{/key}

<style>
  .ways {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
</style>
