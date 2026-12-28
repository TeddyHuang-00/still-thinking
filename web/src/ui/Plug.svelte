<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { plugs } from '../engine/games'
  import type { Plug } from '../engine/protocol'
  import { text } from '../text'
  import Switch from './Switch.svelte'

  let { plug }: { plug: Plug } = $props()

  const words = $derived(text.power)
  const power = $derived(engine.power!)
  const on = $derived(power.plugged[plugs.indexOf(plug)]!)
  const note = $derived.by(() => {
    if (power.balanced) return words.balanced
    const effect = plug === 'hand' ? words.hand : words.crew
    return effect(power.voltage, power.takes)
  })
</script>

<!-- Charge has the colour of the game that makes it, on every page. -->
<div
  class={{ crew: plug !== 'hand' }}
  style:--accent="var(--snake-accent)"
  style:--on-accent="var(--snake-on-accent)"
>
  <Switch
    label={plug === 'hand' ? words.plugHand : words.plugCrew}
    {note}
    {on}
    fixed={power.balanced}
    onchange={(on) => engine.act({ plug: { plug, on } })}
  />
</div>

<style>
  /* Keeps the switch near its label, where everything is in the middle. */
  @media (min-width: 48rem) {
    .crew {
      width: 100%;
      max-width: 22rem;
      margin-inline: auto;
    }
  }
</style>
