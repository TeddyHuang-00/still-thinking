<script lang="ts">
  import type { ArrowView } from '../../engine/protocol'
  import { appearance } from '../../themes/appearance.svelte'
  import { turns, wayOf } from './way'

  interface Props {
    arrow: ArrowView
    /** Cells in a row of the board. */
    width: number
    /** How far it will go. The way ahead has to be there before. */
    beyond?: number
  }

  let { arrow, width, beyond = 0 }: Props = $props()

  const look = $derived(appearance.theme!.skins.arrow)
  const long = $derived(arrow.cells.length - 1)
  const head = $derived(arrow.cells[0]!)
  const way = $derived(wayOf(arrow, width, beyond))
</script>

<path
  class="shaft"
  d={way}
  stroke-width={look.width}
  stroke-linejoin={look.corners}
  stroke-linecap={look.corners === 'round' ? 'round' : 'butt'}
  stroke-dasharray="{long} 999"
/>
<g
  transform="translate({(head % width) + 0.5} {Math.floor(head / width) + 0.5}) rotate({turns[
    arrow.heading
  ]})"
>
  <path class="head" d={look.head} stroke-linejoin={look.corners} />
</g>

<style>
  /* `--away` is how many cells it has gone. It runs along its own way, and its head
     straight ahead. Without a unit, Firefox would leave the shaft where it is. */
  .shaft {
    fill: none;
    stroke: currentColor;
    stroke-dashoffset: calc(var(--away, 0) * -1px);
  }

  .head {
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 0.06;
    translate: 0 calc(var(--away, 0) * -1px);
  }
</style>
