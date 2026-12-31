<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()

  const hues = ['blue', 'teal', 'yellow', 'orange', 'green', 'red', 'pink', 'purple']
  const hue = $derived(hues[(disk - 1) % hues.length])
</script>

<!-- A bar. Odd and even ones differ, because the solution depends on it. -->
<span class={{ odd: disk % 2 === 1 }} style:--hue="var(--{hue})"><b>{disk}</b></span>

<style>
  span {
    --fill: color-mix(in srgb, var(--hue) var(--tint), var(--surface));

    position: absolute;
    inset: 2px 0;
    display: grid;
    place-items: center;
    border: 1px solid var(--hue);
    background: var(--fill);
  }

  .odd {
    background: repeating-linear-gradient(
      135deg in srgb,
      color-mix(in srgb, var(--hue) 55%, var(--fill)) 0 1.5px,
      var(--fill) 1.5px 6px
    );
  }

  b {
    padding-inline: 0.3em;
    background: var(--fill);
    color: var(--text);
    font: 500 min(1rem, var(--disk-height) * 0.56) / 1.2 var(--font-body);
  }
</style>
