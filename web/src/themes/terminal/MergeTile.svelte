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
    border: 1px solid color-mix(in srgb, var(--merge-accent) 45%, transparent);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--merge-accent) var(--strength), var(--surface));
    font: 700 calc(var(--cell) * min(0.38, 1.35 / var(--digits))) / 1 var(--font-body);
  }

  .solid {
    color: var(--merge-on-accent);
  }

  /* As bright as the letters, unlike any numbered tile. */
  .wild {
    border-color: var(--text);
    background: var(--text);
    color: var(--background);
  }
</style>
