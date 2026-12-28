<script lang="ts">
  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  const ink = $derived(Math.min(((power ?? 1) - 1) / 9, 1))
  const solid = $derived(ink >= 0.5)
  /** Nothing in between, where no letter would be readable. */
  const strength = $derived(solid ? 80 + 20 * ink : 8 + 60 * ink)
</script>

<span class={{ solid, wild: !power }} style:--strength="{strength}%" style:--digits={label.length}>
  {label}
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: var(--radius);
    background:
      linear-gradient(165deg, rgb(255 255 255 / 0.2), transparent 55%),
      color-mix(in srgb, var(--merge-accent) var(--strength), var(--surface));
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.3),
      inset 0 0 0 1px color-mix(in srgb, var(--merge-accent) 35%, transparent);
    font: 700 calc(var(--cell) * min(0.38, 1.35 / var(--digits))) / 1 var(--font-body);
  }

  .solid {
    color: var(--merge-on-accent);
  }

  /* As bright as the letters, unlike any numbered tile. */
  .wild {
    background: var(--text);
    color: var(--background);
  }
</style>
