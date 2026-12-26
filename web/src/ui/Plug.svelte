<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { games, plugs } from '../engine/games'
  import type { Plug } from '../engine/protocol'
  import { text } from '../text'
  import Switch from './Switch.svelte'

  let { plug }: { plug: Plug } = $props()

  const words = text.power
  const power = $derived(engine.power!)
  const on = $derived(power.plugged[plugs.indexOf(plug)]!)
  const note = $derived.by(() => {
    if (plug === 'hand') return words.hand(power.voltage)
    if (on && power.share < 0.995) return words.low(power.share)
    const appetite = power.appetite[games.indexOf(plug)]!
    return words.crew(power.voltage, appetite)
  })
</script>

<!-- Charge has the colour of the game that makes it, on every page. -->
<div style:--accent="var(--snake-accent)" style:--on-accent="var(--snake-on-accent)">
  <Switch
    label={plug === 'hand' ? words.plugHand : words.plugCrew}
    {note}
    {on}
    onchange={(on) => engine.act({ type: 'plug', detail: { plug, on } })}
  />
</div>

<style>
  /* Keeps the switch near its label. */
  div {
    max-width: 22rem;
  }
</style>
