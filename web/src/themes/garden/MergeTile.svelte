<script lang="ts">
  import { petals } from './flowers'

  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  /** Eleven colours up to 2048, and then all over again in the shade. */
  const paint = $derived(power ? ((power - 1) % 11) + 1 : 'wild')
  const flower = $derived(petals(Math.min(12, 3 + Math.max(1, power ?? 9)), 46, 13))
</script>

<!-- A flower that gets one more petal with every step -->
<span
  class={{
    dark: paint === 1 || paint === 2 || paint === 5 || paint === 11,
    late: (power ?? 0) > 11,
  }}
  style:--paint="var(--tile-{paint})"
  style:--digits={label.length}
>
  <svg viewBox="-50 -50 100 100" aria-hidden="true"><path d={flower} /></svg>
  <b>{label}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 20%;
    background: var(--paint);
    box-shadow: var(--tile-shadow);
    color: #fffdf6;
    overflow: hidden;
  }

  .dark {
    color: #20382b;
  }

  .late {
    background: color-mix(in srgb, var(--paint) 72%, #1d1a33);
    color: #fffdf6;
  }

  svg,
  b {
    position: relative;
    grid-area: 1 / 1;
  }

  svg {
    width: 100%;
    fill: #fff;
    opacity: 0.17;
  }

  .dark:not(.late) svg {
    opacity: 0.32;
  }

  b {
    font: 600 calc(var(--cell) * min(0.46, 1.42 / var(--digits))) / 1 var(--font-display);
  }
</style>
