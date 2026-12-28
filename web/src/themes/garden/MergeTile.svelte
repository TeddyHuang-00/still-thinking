<script lang="ts">
  import { petals } from './flowers'

  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  /** Eleven colours up to 2048, and then all over again in the shade. */
  const paint = $derived(power ? ((power - 1) % 11) + 1 : 'wild')
  const flower = $derived(petals(Math.min(12, 3 + Math.max(1, power ?? 9)), 45, 13))
</script>

<!-- A square that was folded along both diagonals. The flower on it gets one more petal with
every step. -->
<span
  class={{
    dark: paint === 1 || paint === 2 || paint === 5 || paint === 11,
    late: (power ?? 0) > 11,
  }}
  style:--paint="var(--tile-{paint})"
  style:--digits={label.length}
>
  <svg viewBox="-50 -50 100 100" aria-hidden="true">
    <path class="shade" transform="translate(1.6 2.8)" d={flower} />
    <path d={flower} />
  </svg>
  <b>{label}</b>
</span>

<style>
  span {
    --base: var(--paint);

    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 2px 3px 2px 4px;
    background:
      conic-gradient(
        from -45deg,
        rgb(255 255 255 / 15%) 25%,
        rgb(0 0 0 / 5%) 25% 50%,
        rgb(0 0 0 / 12%) 50% 75%,
        rgb(255 255 255 / 4%) 75%
      ),
      var(--grain), var(--base);
    box-shadow: var(--tile-shadow);
    color: #fffdf6;
    overflow: hidden;
  }

  .dark {
    color: #20382b;
  }

  .late {
    --base: color-mix(in srgb, var(--paint) 72%, #1d1a33);

    color: #fffdf6;
  }

  svg,
  b {
    position: relative;
    grid-area: 1 / 1;
  }

  svg {
    width: 100%;
    fill: color-mix(in srgb, var(--base), #fff 13%);
  }

  .dark:not(.late) svg {
    fill: color-mix(in srgb, var(--base), #fff 34%);
  }

  .shade {
    fill: #0b2417;
    opacity: 0.2;
  }

  b {
    font: 400 calc(var(--cell) * min(0.52, 1.7 / var(--digits))) / 1 var(--font-display);
  }
</style>
