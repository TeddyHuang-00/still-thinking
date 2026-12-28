<script lang="ts">
  import type { Snippet } from 'svelte'
  import { untrack } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { engine } from '../engine/client.svelte'
  import type { FrameProps } from '../themes/types'
  import { shellWords as say } from '../text/shell'
  import { remembered } from '../ui/memory'
  import History from './History.svelte'
  import Prompt from './Prompt.svelte'
  import { shell } from './shell.svelte'
  import { typist } from './typist'

  interface Props extends Pick<FrameProps, 'pages' | 'page' | 'onturn' | 'tools'> {
    /** Draws what stands before every command, given the folder and whether it went well. */
    mark: Snippet<[folder: string, ok: boolean]>
    /** Whether the output is there until the player hides it. */
    opens?: boolean
  }

  let { pages, page, onturn, tools, mark, opens = false }: Props = $props()

  /** Such screens have room for the output beside everything else. */
  const roomy = new MediaQuery('(min-width: 72rem) and (min-height: 44rem)')
  const kept = remembered('console')

  let prompt = $state<ReturnType<typeof Prompt>>()
  /** Whether the player wants to see the output all the time. */
  let pinned = $state(untrack(() => kept.has('open') || (opens && !kept.has('closed'))))
  /** Whether the last command had something to say. */
  let says = $state(false)
  const docked = $derived(pinned && roomy.current)
  const open = $derived(docked || says)

  export function focus() {
    prompt?.focus()
  }

  // Commands work with whatever the page offers.
  $effect.pre(() => {
    shell.around = { pages, page, onturn, tools }
  })

  $effect(() => {
    if (engine.view) typist.look(engine.view)
  })

  // The output lies over the page, so it makes room for another one.
  $effect(() => {
    void page
    untrack(() => (says = false))
  })

  // It goes as soon as there is nothing to read, too.
  let seen = untrack(() => shell.entries)
  $effect(() => {
    const { entries } = shell
    if (entries === seen) return
    seen = entries
    const last = entries.at(-1)
    says = last !== undefined && last.reply.length > 0
  })

  function toggle() {
    const show = !open
    if (!roomy.current) {
      says = show
      return
    }
    pinned = show
    if (!show) says = false
    kept.set([show ? 'open' : 'closed'])
  }
</script>

<section class={['console', { open, docked }]} aria-label={say.prompt}>
  {#if open}
    <div class="output">
      <History {mark} />
    </div>
  {/if}
  <div class="input">
    <div class="field">
      <Prompt bind:this={prompt} told={open} onleave={() => (says = false)}>
        {#snippet mark()}
          <span class="mark">
            {#if shell.question}<b>{say.sure}</b>{:else}{@render line()}{/if}
          </span>
        {/snippet}
      </Prompt>
    </div>
    <button
      type="button"
      class="toggle"
      aria-expanded={open}
      aria-label={open ? say.hide : say.open}
      onclick={toggle}
    >
      {open ? '▼' : '▲'}
    </button>
  </div>
</section>

{#snippet line()}{@render mark(shell.folder, shell.ok)}{/snippet}

<style>
  .console {
    position: relative;
    display: grid;
    min-width: 0;
  }

  /* Lies over the page, right above the line. */
  .output {
    position: absolute;
    inset: auto 0 100%;
    display: grid;
    max-height: min(50dvh, 24rem);
    border: 1px solid var(--outline);
    border-width: 1px 0 0;
    background: var(--surface);
  }

  .output > :global(*) {
    max-height: inherit;
    padding: 0.6rem 0.75rem;
  }

  .docked > .output {
    position: static;
    height: 11rem;
    border: 0;
    background: none;
  }

  .docked > .output > :global(*) {
    max-height: 100%;
    padding: 0.2rem 0;
  }

  .input {
    display: flex;
    align-items: start;
    gap: 0.5rem;
    min-width: 0;
  }

  .field {
    flex: 1;
    min-width: 0;
  }

  .mark {
    flex: none;
    white-space: nowrap;
  }

  b {
    font-weight: inherit;
  }

  .toggle {
    flex: none;
    width: 2.25rem;
    height: 2.1rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-soft);
    font-size: 0.7rem;
    cursor: pointer;
    touch-action: manipulation;
  }
</style>
