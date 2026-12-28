<script lang="ts">
  let { power }: { power?: number } = $props()

  const hues = ['blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple']
  /** How far the last sheet is from the first one, as a share of the cell. */
  const ROOM = 0.2

  const label = $derived(power ? String(2 ** power) : '★')
  const sheets = $derived(Math.max(0, (power ?? 1) - 1))
  /** The first step is hardly blue, and after all of the colours they start again, in full. */
  const hue = $derived(power ? hues[Math.max(0, power - 2) % hues.length] : 'grey')
  const full = $derived((power ?? 0) > 10)
  const tint = $derived(
    power === 1 ? 'calc(var(--tint) / 2)' : power === 10 ? '45%' : 'var(--tint)',
  )
  const step = $derived(Math.min(0.022, ROOM / Math.max(1, sheets)))
  /** Those behind look out above and on the right. */
  const behind = $derived(
    Array.from({ length: sheets }, (_, at) => {
      const far = `calc(var(--cell) * ${((at + 1) * step).toFixed(4)})`
      return `${far} calc(-1 * ${far}) 0 -1px var(--deep), ${far} calc(-1 * ${far}) 0 0 var(--stroke)`
    }).join(', '),
  )
</script>

<!-- A stack of feature maps, with one more sheet for every doubling -->
<span
  class={{ full, wild: !power }}
  style:--hue="var(--{hue})"
  style:--much={tint}
  style:--digits={label.length}
  style:box-shadow={behind || undefined}
>
  {label}
</span>

<style>
  span {
    --stroke: var(--hue);
    --deep: color-mix(in srgb, var(--hue) calc(var(--much) * 1.7), var(--surface));

    position: absolute;
    inset: 24% 24% 4% 4%;
    display: grid;
    place-items: center;
    border: 1px solid var(--stroke);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--hue) var(--much), var(--surface));
    color: var(--text);
    font: 500 calc(var(--cell) * min(0.32, 0.98 / var(--digits))) / 1 var(--font-body);
  }

  .full {
    --stroke: color-mix(in srgb, var(--hue) 45%, black);
    --deep: color-mix(in srgb, var(--hue) 92%, white);

    background: color-mix(in srgb, var(--hue) 68%, black);
    color: white;
  }

  .wild {
    border-color: var(--text);
    background: var(--text);
    color: var(--background);
  }
</style>
