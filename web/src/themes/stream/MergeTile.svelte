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
    border-radius: 16%;
    background: var(--paint);
    box-shadow: inset 0 0 0 2px var(--stroke);
    color: var(--ink);
  }

  .wild {
    background: conic-gradient(
      from -30deg,
      #ffa9c0 0 60deg,
      #ffd58a 0 120deg,
      #a9e6b9 0 180deg,
      #a3d2ff 0 240deg,
      #cfb8ff 0 300deg,
      #ffc3a0 0
    );
    color: #14183a;
  }

  b {
    font: 800 calc(var(--cell) * min(0.42, 1.36 / var(--digits))) / 1 var(--font-body);
  }
</style>
