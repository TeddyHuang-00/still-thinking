<script lang="ts">
  import type { Snippet } from 'svelte'
  import { shellWords as say } from '../text/shell'
  import Output from './Output.svelte'
  import { shell } from './shell.svelte'

  interface Props {
    /** Draws what stands before every command, given the folder and whether it went well. */
    mark: Snippet<[folder: string, ok: boolean]>
  }

  let { mark }: Props = $props()

  let list = $state<HTMLElement>()

  // The newest is always in view, from its beginning if there is too much of it.
  $effect(() => {
    const last = shell.entries.length > 0 && list?.lastElementChild
    if (last) list!.scrollTop = (last as HTMLElement).offsetTop
  })
</script>

<div class="history" bind:this={list} role="log" aria-label={say.output}>
  {#each shell.entries as { id, folder, typed, reply, ok } (id)}
    <div class="entry">
      <p class="typed">{@render mark(folder, ok)} {typed}</p>
      <div class={{ bad: !ok }}><Output {reply} /></div>
    </div>
  {:else}
    <p class="soft">{say.welcome}</p>
  {/each}
</div>

<style>
  .history {
    position: relative;
    overflow: hidden auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }

  .typed {
    max-width: none;
    overflow-wrap: anywhere;
  }

  .bad {
    color: var(--danger);
  }

  .soft {
    color: var(--text-soft);
  }
</style>
