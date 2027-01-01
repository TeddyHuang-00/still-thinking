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
    reserve,
  }: {
    load: () => Promise<T>
    children: Snippet<[T]>
    /** A window can also be dismissed while the download is pending. */
    onclose?: () => void
    /** The space a panel needs while its files arrive. */
    reserve?: string
  } = $props()

  let attempt = $state(0)
</script>

{#snippet actions()}
  <Button solid onclick={() => attempt++}>{text.missing.retry}</Button>
  {#if engine.saving}<Button onclick={restart}>{text.missing.action}</Button>{/if}
{/snippet}

{#key attempt}
  {#await load()}
    {#if reserve}
      <section style:min-height={reserve}><span role="status">{text.loading}</span></section>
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
  section {
    animation: show 150ms ease-out 450ms backwards;
  }

  @keyframes show {
    from {
      opacity: 0;
    }
  }

  .ways {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
</style>
