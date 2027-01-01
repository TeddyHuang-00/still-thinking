<script lang="ts">
  import type { Snippet } from 'svelte'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import Choice from './Choice.svelte'
  import Portraits from './Portraits.svelte'
  import Slider from './Slider.svelte'
  import Switch from './Switch.svelte'

  /** Takes a choice that comes before them. */
  let { children }: { children: Snippet } = $props()

  /** Clicks are over before the dialog moves out of the way. */
  const PATIENCE = 140
  const FADE = 200

  const all = $derived(appearance.offered)

  let timer: ReturnType<typeof setTimeout> | undefined
  let held = $state<string>()
  const { dataset } = document.documentElement

  /** Shows the page as long as somebody holds a slider, because that is what changes. */
  function hold(id: string) {
    clearTimeout(timer)
    held = id
    timer = setTimeout(() => (dataset.trying = 'yes'), PATIENCE)
  }

  function release() {
    clearTimeout(timer)
    if (!dataset.trying) return
    dataset.trying = 'over'
    timer = setTimeout(() => delete dataset.trying, FADE)
  }

  $effect(() => () => {
    clearTimeout(timer)
    delete dataset.trying
  })
</script>

<div class="options">
  {@render children()}
  {#each all as [id, option] (id)}
    {const { name, of } = $derived(appearance.names.options![id]!)}
    {const value = $derived(appearance.option(id))}
    {#if option.is === 'switch'}
      {const state = $derived(id === 'words' ? appearance.wording : undefined)}
      <Switch
        label={name}
        on={value as boolean}
        fixed={state === 'pending'}
        note={state === 'pending' ? text.loading : undefined}
        onchange={(on) => appearance.change(id, on)}
      />
      {#if state === 'failed'}<p role="alert">{text.missing.body}</p>{/if}
    {:else if option.is === 'amount'}
      <div
        data-tried={id === held ? '' : undefined}
        role="presentation"
        onpointerdown={() => hold(id)}
        onpointerup={release}
        onpointercancel={release}
      >
        <Slider
          label={name}
          value={value as number}
          onchange={(amount) => appearance.change(id, amount)}
        />
      </div>
    {:else if option.pictures}
      <Portraits
        legend={name}
        options={of!}
        pictures={option.pictures}
        credit={option.credit}
        value={value as string}
        onchoose={(one) => appearance.change(id, one)}
      />
    {:else}
      <Choice
        legend={name}
        options={of!}
        value={value as string}
        onchoose={(one) => appearance.change(id, one)}
      />
    {/if}
  {/each}
</div>

<style>
  .options {
    --accent: var(--text);
    --on-accent: var(--background);

    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
    align-items: start;
    gap: 0.75rem 2rem;
  }

  /* These have no label above them. */
  .options > :global(.switch) {
    align-self: end;
  }

  /* The dialog is gone behind it. */
  :global(:root[data-trying='yes']) [data-tried] {
    border-radius: var(--radius);
    outline: var(--line-width) solid var(--outline);
    outline-offset: 0.7rem;
    background: var(--background);
    box-shadow: 0 0 0 0.7rem var(--background);
  }
</style>
