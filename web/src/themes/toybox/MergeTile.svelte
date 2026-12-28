<script lang="ts">
  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  /** Eleven colours up to 2048, and then all over again on dark wood. */
  const paint = $derived(power ? ((power - 1) % 11) + 1 : 'wild')
  const late = $derived((power ?? 0) > 11)
</script>

<!-- Painted cubes, with the wood shining through a little -->
<span
  class={{ dark: !late && (paint === 1 || paint === 2 || paint === 11), late, wild: !power }}
  style:--paint="var(--tile-{paint})"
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
    border-radius: 14%;
    background:
      linear-gradient(165deg, rgb(255 255 255 / 20%), transparent 45%), var(--thin-grain),
      var(--paint);
    box-shadow:
      inset 0 2px 0 rgb(255 255 255 / 42%),
      inset 0 calc(var(--cell) * -0.07) 0 rgb(0 0 0 / 24%),
      var(--cube-shadow);
    color: #fffaf0;
    text-shadow: 0 2px 1px rgb(0 0 0 / 28%);
  }

  .dark {
    color: #2f1608;
    text-shadow: 0 1px 0 rgb(255 255 255 / 40%);
  }

  .late {
    background:
      linear-gradient(165deg, rgb(255 255 255 / 12%), transparent 45%), var(--thin-grain),
      color-mix(in srgb, var(--paint) 45%, #2b1509);
  }

  .wild {
    background: conic-gradient(
      from 200deg,
      #c9432c,
      #d98a2b,
      #6d8a34,
      #2f7a78,
      #3b5f9e,
      #7a4b96,
      #c9432c
    );
  }

  /* A little above the middle, because the lower edge belongs to the front. */
  b {
    margin-bottom: 4%;
    font: 700 calc(var(--cell) * min(0.5, 1.5 / var(--digits))) / 1 var(--font-display);
  }
</style>
