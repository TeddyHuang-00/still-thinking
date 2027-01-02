<!-- How to use a tool. Where things are depends on the look, on the size of the screen and
     on what else is there, so that is found out rather than written down. -->
<script lang="ts">
  import type { Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import { paused } from './assistance'
  import { brought, seenFrom, type Place } from './where.svelte'

  let { tool }: { tool: Upgrade } = $props()

  let here: HTMLElement
  let place = $state<Place>('near')
  const tip = $derived(paused(tool) ? text.noHelp.paused : upgrades[tool].tip)

  $effect(() => {
    const there = brought.get(tool)
    // Whatever is behind a window is neither above nor below.
    if (!there || here.closest('dialog')) {
      place = 'near'
      return
    }
    const look = () => {
      place = seenFrom(here.getBoundingClientRect(), there.getBoundingClientRect())
    }
    look()
    const watcher = new ResizeObserver(look)
    for (const box of [here.parentElement!, there, document.body]) watcher.observe(box)
    return () => watcher.disconnect()
  })
</script>

<span bind:this={here}>{typeof tip === 'function' ? tip(text.tip.places[place]) : tip}</span>
