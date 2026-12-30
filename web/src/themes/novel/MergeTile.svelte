<script lang="ts">
  import { tileColours } from '../hosted/tiles'

  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  const colours = $derived(power ? tileColours(power) : undefined)
</script>

<span
  class={{ wild: !power }}
  style:--paint={colours?.paint}
  style:--ink={colours?.ink}
  style:--digits={label.length}
>
  <b>{label}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--sheen), var(--paint);
    box-shadow: inset 0 0 0 1px var(--gold);
    outline: 1px solid color-mix(in srgb, var(--gold) 70%, transparent);
    outline-offset: -5px;
    color: var(--ink);
  }

  .wild {
    background: conic-gradient(
      from -30deg,
      #f7a8bd 0 60deg,
      #f6d093 0 120deg,
      #a9dcb8 0 180deg,
      #a3c8f4 0 240deg,
      #c8b4f4 0 300deg,
      #f7c3a4 0
    );
    color: #14102a;
  }

  b {
    font: 700 calc(var(--cell) * min(0.5, 1.6 / var(--digits))) / 1 var(--font-display);
    -webkit-text-stroke: 0.015em;
  }
</style>
