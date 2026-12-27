<script lang="ts">
  import { onMount } from 'svelte'
  import { album } from '../text/album'
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Album from './Album.svelte'
  import Dialog from './Dialog.svelte'
  import Figures from './Figures.svelte'
  import { news } from './news.svelte'

  let { onclose }: { onclose: () => void } = $props()

  const tabs = ['stamps', 'figures'] as const
  let tab = $state<(typeof tabs)[number]>('stamps')
  /** Those that the player finds in the album for the first time. */
  const fresh = [...news.unseen]

  onMount(() => {
    news.read()
    engine.count(true)
    return () => engine.count(false)
  })
</script>

<Dialog heading={text.records} {onclose} size="page" long>
  {#snippet top()}
    <div class="tabs" role="group" aria-label={text.records}>
      {#each tabs as each (each)}
        <button type="button" aria-pressed={tab === each} onclick={() => (tab = each)}>
          {album.tabs[each]}
        </button>
      {/each}
    </div>
  {/snippet}
  {#if engine.records}
    {#if tab === 'stamps'}
      <Album {fresh} records={engine.records} />
    {:else}
      <Figures records={engine.records} />
    {/if}
  {/if}
</Dialog>

<style>
  .tabs {
    display: flex;
    gap: 0.25rem;
  }

  .tabs button {
    min-height: 2.75rem;
    padding: 0.4rem 0.9rem;
    border: 0;
    border-bottom: 4px solid transparent;
    background: none;
    color: var(--text-soft);
    font-weight: 700;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  .tabs [aria-pressed='true'] {
    border-color: var(--text);
    color: var(--text);
  }

  @media (hover: hover) and (pointer: fine) {
    .tabs button:hover {
      color: var(--text);
    }
  }
</style>
