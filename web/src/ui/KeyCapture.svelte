<script lang="ts">
  import { on } from 'svelte/events'
  import { menuWords } from '../text/menu'
  import Button from './Button.svelte'
  import {
    allowed,
    assigned,
    conflict,
    edit,
    label,
    swap,
    type Layout,
    type Pairs,
    type Slot,
  } from './bindings'
  import { takenBy, type Section } from './key-rows'
  import { keyName } from './keys'

  let {
    anchor,
    slot,
    layout,
    visible,
    save,
    cancel,
  }: {
    anchor: HTMLButtonElement
    slot: Slot
    layout: Layout
    visible: Section[]
    save: (pairs: Pairs) => void
    cancel: () => void
  } = $props()
  const words = $derived(menuWords.bindings)
  let prompt: HTMLElement
  let warning = $state('')
  let exchange = $state.raw<Pairs>()
  const current = $derived(assigned(layout, slot))

  function finish(pairs?: Pairs) {
    anchor.focus({ preventScroll: true })
    if (pairs) save(pairs)
    else cancel()
  }

  function tryKey(key: string) {
    exchange = undefined
    if (key === current) return finish()
    if (!allowed(slot, key)) {
      warning = words.blocked
      return
    }
    const other = conflict(layout, slot.id, key)
    if (other) {
      warning = [label(key), words.used, takenBy(visible, other)].join(' · ')
      exchange = swap(layout, slot, other)
      return
    }
    finish(edit([...layout], slot.id, key))
  }

  function capture(event: KeyboardEvent) {
    if (event.isComposing || event.key === 'Tab') return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      finish()
      return
    }
    // Tab moves through the action buttons normally. Listen only on the chosen key.
    if (event.target !== anchor) return
    event.stopPropagation()
    if (event.ctrlKey || event.altKey || event.metaKey || event.key === 'Shift') return
    event.preventDefault()
    if (!event.repeat) tryKey(keyName(event))
  }

  $effect(() => {
    const button = anchor
    button.focus({ preventScroll: true })
    prompt.scrollIntoView({ block: 'nearest' })
    const stop = on(window, 'keydown', capture, { capture: true })
    const leave = on(window, 'focusin', (event) => {
      if (event.target !== button && !prompt.contains(event.target as Node)) cancel()
    })
    return () => {
      stop()
      leave()
    }
  })
</script>

<div class="prompt" bind:this={prompt}>
  <p role="status">{warning || words.press}</p>
  <div>
    {#if exchange}<Button solid onclick={() => finish(exchange)}>{words.swap}</Button>{/if}
    {#if current}<Button onclick={() => tryKey('')}>{words.clear}</Button>{/if}
    {#if slot.initial && current !== slot.initial}
      <Button
        onclick={() => {
          anchor.focus()
          tryKey(slot.initial)
        }}
      >
        {words.reset} · {label(slot.initial)}
      </Button>
    {/if}
    <Button onclick={() => finish()}>{words.cancel}</Button>
  </div>
</div>

<style>
  .prompt {
    display: grid;
    gap: 0.45rem;
    padding: 0.6rem;
    border: var(--line-width) solid var(--outline);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--accent) 7%, var(--background));
    scroll-margin-block: 4rem;
  }
  .prompt div {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .prompt :global(.button) {
    min-height: 2.2rem;
    padding: 0.35rem 0.65rem;
  }
</style>
