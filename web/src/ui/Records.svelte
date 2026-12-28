<script lang="ts">
  import { onMount } from 'svelte'
  import { album } from '../text/album'
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Album from './Album.svelte'
  import Dialog from './Dialog.svelte'
  import Figures from './Figures.svelte'
  import { news } from './news.svelte'
  import Tabs from './Tabs.svelte'

  let { onclose }: { onclose: () => void } = $props()

  let tab = $state<keyof typeof album.tabs>('stamps')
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
    <Tabs
      label={text.records}
      tabs={album.tabs}
      value={tab}
      onchoose={(chosen) => (tab = chosen)}
    />
  {/snippet}
  {#if engine.records}
    {#if tab === 'stamps'}
      <Album {fresh} records={engine.records} />
    {:else}
      <Figures records={engine.records} />
    {/if}
  {/if}
</Dialog>
